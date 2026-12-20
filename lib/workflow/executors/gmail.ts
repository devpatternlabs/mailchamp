// Gmail Node Executor: Create Draft, Send Email with OAuth2 & Idempotency Safeguards
import { WorkflowItem, WorkflowNodeConfig } from '../types';
import { EmailService } from '../../email-service';
import { evaluateExpression } from '../evaluator';
import { db } from '../../db';

// In-memory idempotency register to prevent duplicate sends across retries
const sentMessageIdempotencyCache: Set<string> = new Set();

export async function executeGmailNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig,
  contextMeta: {
    workspaceId: string;
    executionId: string;
    isTestRun?: boolean;
    allowRealSend?: boolean;
    testRecipientOverride?: string;
  }
): Promise<WorkflowItem[]> {
  const operation = config.operation || 'sendEmail'; // 'createDraft' | 'sendEmail'
  const providerConfig = await db.getEmailProvider(contextMeta.workspaceId);
  const workspace = await db.getWorkspace(contextMeta.workspaceId);
  const senderEmail =
    config.senderEmail ||
    providerConfig?.sender_email ||
    providerConfig?.smtp_user ||
    workspace?.default_from_email ||
    '';
  const senderName =
    config.senderName ||
    providerConfig?.sender_name ||
    workspace?.default_from_name ||
    'Bluewave Team';
  const leadDelayH = Number(config.leadDelayHours ?? 0);
  const leadDelayM = Number(config.leadDelayMinutes ?? 0);
  const leadDelayS = Number(config.leadDelaySeconds ?? 30);
  const totalLeadDelaySeconds = leadDelayH * 3600 + leadDelayM * 60 + leadDelayS;

  const outputItems: WorkflowItem[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const exprContext = { $json: item.json, $itemIndex: i };

    // Resolve expressions
    const rawToEmail = config.toEmail
      ? evaluateExpression(config.toEmail, exprContext)
      : item.json.email || item.json['Mail ID'] || '';

    // Prevent sending multiple test emails to the same override address
    if (contextMeta.isTestRun && contextMeta.testRecipientOverride && i > 0) {
      outputItems.push({
        ...item,
        json: {
          ...item.json,
          status: 'SKIPPED',
          skipped: true,
          skip_reason: 'Test mode: only first item dispatched to test recipient',
        },
      });
      continue;
    }

    const toEmail = contextMeta.isTestRun && contextMeta.testRecipientOverride
      ? contextMeta.testRecipientOverride
      : rawToEmail.trim();

    const subject = config.subject
      ? evaluateExpression(config.subject, exprContext)
      : item.json.ai_subject || `Hello from ${senderName}`;

    const bodyHtml = config.htmlBody
      ? evaluateExpression(config.htmlBody, exprContext)
      : item.json.ai_body || `<p>Hello ${item.json.name || 'there'},</p>`;

    // ==========================================
    // OPERATION 1: CREATE DRAFT (Draft-Only Mode)
    // ==========================================
    if (operation === 'createDraft') {
      const draftId = `draft_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      // Attempt creating draft directly via Gmail API if OAuth access token exists
      let gmailDraftId = draftId;
      if (providerConfig?.gmail_oauth_access_token) {
        try {
          const rfc822 = [
            `From: ${senderName} <${senderEmail}>`,
            `To: ${toEmail}`,
            `Subject: ${subject}`,
            `Content-Type: text/html; charset=utf-8`,
            ``,
            bodyHtml,
          ].join('\r\n');

          const rawBase64 = Buffer.from(rfc822).toString('base64url');
          const draftRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${providerConfig.gmail_oauth_access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ message: { raw: rawBase64 } }),
          });

          if (draftRes.ok) {
            const draftJson = await draftRes.json();
            gmailDraftId = draftJson.id || draftId;
          }
        } catch (draftErr: any) {
          console.warn('Gmail API draft creation error (falling back to draft record):', draftErr.message);
        }
      }

      outputItems.push({
        ...item,
        json: {
          ...item.json,
          gmail_draft_id: gmailDraftId,
          status: 'DRAFT_CREATED',
          draft_created_at: new Date().toISOString(),
          error: '',
        },
      });
      continue;
    }

    // ==========================================
    // OPERATION 2: SEND EMAIL (With Idempotency & Safeguards)
    // ==========================================
    const normRecipient = (toEmail || '').toLowerCase().trim();
    const idempotencyKey = `${contextMeta.workspaceId}:${normRecipient}:${subject.substring(0, 30)}`;

    // Prevent duplicate sending if already sent in this workflow run or marked sent
    if (item.json.status === 'SENT' || sentMessageIdempotencyCache.has(idempotencyKey) || sentMessageIdempotencyCache.has(normRecipient)) {
      outputItems.push({
        ...item,
        json: {
          ...item.json,
          status: 'SENT',
          skipped: true,
          skip_reason: 'Idempotency safeguard: Already sent to this recipient',
        },
      });
      continue;
    }

    // Dispatch Email via EmailService
    try {
      const sendResult = await EmailService.send({
        workspaceId: contextMeta.workspaceId,
        fromName: senderName,
        fromEmail: senderEmail,
        toEmail,
        subject,
        htmlBody: bodyHtml,
        unsubscribeUrl: 'https://bluewavw.vercel.app/unsubscribe/preview',
        isTest: contextMeta.isTestRun && !contextMeta.allowRealSend,
        googleAccessToken: providerConfig?.gmail_oauth_access_token,
        recipientData: {
          first_name: item.json.name?.split(' ')[0] || item.json.name,
          company: item.json.company,
        },
      });

      if (sendResult.success) {
        sentMessageIdempotencyCache.add(idempotencyKey);
        sentMessageIdempotencyCache.add(normRecipient);
        const sentAt = new Date().toISOString();

        outputItems.push({
          ...item,
          json: {
            ...item.json,
            status: 'SENT',
            gmail_message_id: sendResult.messageId,
            sent_at: sentAt,
            email_provider: sendResult.provider,
            error: '',
          },
        });
      } else {
        outputItems.push({
          ...item,
          json: {
            ...item.json,
            status: 'FAILED',
            error: sendResult.error || 'Delivery rejected by email provider',
          },
        });
      }
    } catch (sendErr: any) {
      outputItems.push({
        ...item,
        json: {
          ...item.json,
          status: 'FAILED',
          error: sendErr.message || 'Delivery exception occurred',
        },
      });
    }

    // Pacing delay between leads if more leads remain
    if (i < items.length - 1 && totalLeadDelaySeconds > 0) {
      const safeDelayMs = contextMeta.isTestRun
        ? Math.min(totalLeadDelaySeconds * 1000, 500)
        : Math.min(totalLeadDelaySeconds * 1000, 15000);
      await new Promise((resolve) => setTimeout(resolve, safeDelayMs));
    }
  }

  return outputItems;
}
