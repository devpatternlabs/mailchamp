// Campaign & Automation Queue Engine
import crypto from 'crypto';
import { db } from './db';
import { EmailService } from './email-service';
import { Campaign, Contact } from '@/packages/types';

export interface SendCampaignJobResult {
  campaignId: string;
  totalRecipients: number;
  sentCount: number;
  skippedCount: number;
  errors: string[];
}

export class QueueService {
  /**
   * Send or enqueue a campaign batch with full deliverability safeguards.
   */
  public static async processCampaignSend(
    workspaceId: string,
    campaignId: string,
    oauthTokens?: { googleAccessToken?: string; googleRefreshToken?: string; googleEmail?: string }
  ): Promise<SendCampaignJobResult> {
    const campaign = await db.getCampaign(campaignId, workspaceId);
    if (!campaign) {
      throw new Error(`Campaign ${campaignId} not found`);
    }

    if (campaign.status === 'completed') {
      throw new Error(`Campaign ${campaignId} has already been sent`);
    }

    // 1. Verify Sender Domain & Resolve Active Sender before proceeding
    let effectiveFromEmail = campaign.from_email;
    const providerConfig = await db.getEmailProvider(workspaceId);
    if (
      (!effectiveFromEmail ||
        effectiveFromEmail.endsWith('@bluewave.mail') ||
        effectiveFromEmail.endsWith('@example.com')) &&
      providerConfig?.sender_email
    ) {
      effectiveFromEmail = providerConfig.sender_email;
    }

    const senderDomain = (effectiveFromEmail || '').split('@')[1]?.toLowerCase() || '';
    const isPublicWebmail = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'].includes(senderDomain);
    const isSystemDomain = [
      'bluewave.mail',
      'bluewavw.vercel.app',
      'bluewave-mail.vercel.app',
      'bluewave-studio.vercel.app',
      'localhost',
    ].includes(senderDomain);
    const domains = await db.getSenderDomains(workspaceId);
    const domainRecord = domains.find((d) => d.domain.toLowerCase() === senderDomain);

    if (!isPublicWebmail && !isSystemDomain && (!domainRecord || domainRecord.verification_status !== 'verified')) {
      throw new Error(`Invalid sender domain: "${senderDomain}" is not verified. Please verify DNS records.`);
    }

    // Set campaign status to 'sending'
    await db.updateCampaign(campaignId, workspaceId, { status: 'sending' });

    // 2. Fetch audience contacts
    let contacts: Contact[] = [];
    if (campaign.segment_id === 'all') {
      contacts = await db.getContacts(workspaceId);
    } else {
      const seg = await db.getSegment(campaign.segment_id, workspaceId);
      if (seg) {
        const allContacts = await db.getContacts(workspaceId);
        contacts = allContacts.filter((c) => {
          const results = seg.conditions.map((cond) => {
            if (cond.field === 'tag') return c.tags.includes(cond.value);
            if (cond.field === 'status') return c.status === cond.value;
            if (cond.field === 'email') return c.email.toLowerCase().includes(String(cond.value).toLowerCase());
            return true;
          });
          return seg.match_type === 'all' ? results.every(Boolean) : results.some(Boolean);
        });
      } else {
        // Tag-based fallback segment
        contacts = await db.getContacts(workspaceId, { tag: campaign.segment_id });
      }
    }

    // 3. Prepare recipients with deduplication and idempotency
    const existingRecipients = await db.getRecipients(campaignId, workspaceId);
    const existingContactIds = new Set(existingRecipients.map((r) => r.contact_id));

    const newRecipients = contacts
      .filter((c) => !existingContactIds.has(c.id))
      .map((c) => ({
        workspace_id: workspaceId,
        campaign_id: campaignId,
        contact_id: c.id,
        status: 'queued' as const,
        unsubscribe_token: `unsub-${crypto.randomBytes(16).toString('hex')}`,
      }));

    if (newRecipients.length > 0) {
      await db.createRecipientsBatch(newRecipients);
    }

    const allRecipients = await db.getRecipients(campaignId, workspaceId);
    let sentCount = 0;
    let skippedCount = 0;
    const errors: string[] = [];

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://bluewavw.vercel.app')).replace(/\/$/, '');

    // 4. Atomic per-recipient execution with double-check suppression
    for (const recipient of allRecipients) {
      if (['delivered', 'opened', 'clicked', 'skipped'].includes(recipient.status)) {
        continue; // Idempotency check: already processed
      }

      const contact = await db.getContact(recipient.contact_id, workspaceId);
      if (!contact) {
        await db.updateRecipient(recipient.id, { status: 'skipped', skip_reason: 'Contact not found' });
        skippedCount++;
        continue;
      }

      // Recheck suppression immediately before delivery
      const isSuppressed = await db.isSuppressed(workspaceId, contact.email);
      if (contact.status !== 'subscribed' || isSuppressed) {
        await db.updateRecipient(recipient.id, {
          status: 'skipped',
          skip_reason: isSuppressed ? 'Email is in suppression list' : `Contact status is ${contact.status}`,
        });
        skippedCount++;
        continue;
      }

      const unsubscribeUrl = `${appUrl}/unsubscribe/${recipient.unsubscribe_token}`;

      const sendResult = await EmailService.send({
        workspaceId,
        fromName: campaign.from_name,
        fromEmail: campaign.from_email || oauthTokens?.googleEmail || '',
        toEmail: contact.email,
        subject: campaign.subject,
        htmlBody: campaign.html_body,
        textBody: campaign.text_body,
        unsubscribeUrl,
        recipientId: recipient.id,
        campaignId,
        googleAccessToken: oauthTokens?.googleAccessToken,
        googleRefreshToken: oauthTokens?.googleRefreshToken,
        idempotencyKey: `recipient:${recipient.id}`,
        recipientData: {
          first_name: contact.first_name,
          last_name: contact.last_name,
          tags: contact.tags,
          custom_fields: contact.custom_fields,
        },
      });

      if (sendResult.success) {
        sentCount++;
        await db.updateRecipient(recipient.id, {
          status: 'delivered',
          provider_message_id: sendResult.messageId,
          delivered_at: new Date().toISOString(),
        });

        // Record initial delivery event
        await db.recordSendingEvent({
          workspace_id: workspaceId,
          recipient_id: recipient.id,
          provider_event_id: `evt-deliv-${recipient.id}`,
          event_type: 'delivered',
          payload: { provider: sendResult.provider, messageId: sendResult.messageId },
        });
      } else {
        errors.push(`${contact.email}: ${sendResult.error}`);
        await db.updateRecipient(recipient.id, {
          status: 'skipped',
          last_error: sendResult.error,
          skip_reason: sendResult.error,
        });
        skippedCount++;
      }
    }

    // 5. Finalize campaign state
    await db.updateCampaign(campaignId, workspaceId, {
      status: 'completed',
      sent_at: new Date().toISOString(),
      total_recipients: allRecipients.length,
      delivered_count: sentCount,
    });

    return {
      campaignId,
      totalRecipients: allRecipients.length,
      sentCount,
      skippedCount,
      errors,
    };
  }

  /**
   * Verify provider webhook signature (HMAC-SHA256)
   */
  public static verifyWebhookSignature(payload: string, signature: string | null, secret: string): boolean {
    if (!signature || !secret) return false;
    try {
      const hmac = crypto.createHmac('sha256', secret);
      const digest = hmac.update(payload).digest('hex');
      return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
    } catch {
      return false;
    }
  }

  /**
   * Ingest provider webhook event safely and idempotently.
   */
  public static async handleWebhookEvent(event: {
    id: string;
    type: 'delivered' | 'opened' | 'clicked' | 'bounced' | 'complained' | 'unsubscribed';
    recipient_id: string;
    workspace_id: string;
    payload?: any;
  }) {
    return db.recordSendingEvent({
      workspace_id: event.workspace_id,
      recipient_id: event.recipient_id,
      provider_event_id: event.id,
      event_type: event.type,
      payload: event.payload || {},
    });
  }

  /**
   * Advance automation enrollments through their next step.
   */
  public static async tickAutomationFlows(workspaceId: string) {
    const flows = await db.getAutomationFlows(workspaceId);
    const activeFlows = flows.filter((f) => f.status === 'active');

    for (const flow of activeFlows) {
      const enrollments = await db.getEnrollments(flow.id, workspaceId);
      for (const enr of enrollments.filter((e) => e.status === 'active')) {
        // Find next node in graph
        const currentNode = enr.current_node;
        const outEdge = flow.graph.edges.find((e) => e.source === currentNode);

        if (!outEdge) {
          enr.status = 'completed';
          enr.execution_log.push({
            node_id: 'finish',
            action: 'journey_completed',
            timestamp: new Date().toISOString(),
          });
          continue;
        }

        const nextNode = flow.graph.nodes.find((n) => n.id === outEdge.target);
        if (nextNode) {
          enr.current_node = nextNode.id;
          enr.execution_log.push({
            node_id: nextNode.id,
            action: `executed_${nextNode.type}`,
            timestamp: new Date().toISOString(),
            result: nextNode.data.label,
          });
        }
      }
    }
  }
}
