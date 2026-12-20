// Universal Email Transport Provider (SMTP / Resend / AWS SES / Sandbox)
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { db, DEFAULT_WORKSPACE_ID } from './db';
import { renderSafeEmail } from '@/packages/email/render';
import { EmailProviderConfig } from '@/packages/types';
import { getGoogleOAuthClientId, getGoogleOAuthClientSecret } from './google-auth';

export interface SendEmailPayload {
  workspaceId: string;
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  unsubscribeUrl: string;
  recipientId?: string;
  campaignId?: string;
  isTest?: boolean;
  googleAccessToken?: string;
  googleRefreshToken?: string;
  appPassword?: { email?: string; pass?: string; name?: string };
  idempotencyKey?: string;
  recipientData?: {
    first_name?: string;
    last_name?: string;
    tags?: string[];
    custom_fields?: Record<string, any>;
  };
}

export interface SendResult {
  success: boolean;
  provider: 'smtp' | 'resend' | 'ses' | 'sandbox';
  messageId: string;
  status: 'accepted' | 'delivered' | 'rejected' | 'failed';
  error?: string;
}

export function getBaseAppUrl(): string {
  if (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes('localhost')) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return 'https://bluewavw.vercel.app';
}

// Anti-duplicate protection: cooldown map tracking (normalizedRecipient -> timestamp)
// Strictly prevents multiple emails to the same recipient across triggers/retries
const recentRecipientDispatches = new Map<string, number>();
const RECIPIENT_COOLDOWN_MS = 60 * 1000; // 60s cooldown per recipient

export class EmailService {
  /**
   * Test connection to configured email provider.
   */
  public static async testConnection(config: Partial<EmailProviderConfig>): Promise<{ success: boolean; error?: string }> {
    if (config.provider_type === 'smtp' || config.provider_type === 'gmail') {
      try {
        const isGmail = config.provider_type === 'gmail' || config.smtp_host === 'smtp.gmail.com';
        const host = isGmail ? 'smtp.gmail.com' : (config.smtp_host || 'localhost');
        const port = isGmail ? 587 : (Number(config.smtp_port) || 587);
        const user = config.smtp_user || config.sender_email;
        const pass = config.smtp_pass;

        let authConfig: any;
        if (isGmail && (config.gmail_oauth_refresh_token || config.gmail_oauth_access_token)) {
          authConfig = {
            type: 'OAuth2',
            user,
            clientId: config.gmail_oauth_client_id || getGoogleOAuthClientId(),
            clientSecret: config.gmail_oauth_client_secret || getGoogleOAuthClientSecret(),
            refreshToken: config.gmail_oauth_refresh_token,
            accessToken: config.gmail_oauth_access_token,
          };
        } else if (user && pass) {
          authConfig = { user, pass };
        }

        const transporter = nodemailer.createTransport(
          isGmail
            ? {
                service: 'gmail',
                auth: authConfig,
                connectionTimeout: 10000,
                greetingTimeout: 8000,
                socketTimeout: 15000,
                tls: { rejectUnauthorized: false },
              }
            : {
                host,
                port,
                secure: config.smtp_secure ?? port === 465,
                auth: authConfig,
                connectionTimeout: 10000,
                greetingTimeout: 8000,
                socketTimeout: 15000,
                tls: { rejectUnauthorized: false },
              }
        );
        await transporter.verify();
        return { success: true };
      } catch (err: any) {
        if (err.message?.includes('535-5.7.8') || err.message?.includes('Username and Password not accepted')) {
          return {
            success: false,
            error: 'Google authentication rejected. Please verify: 1) 2-Step Verification is turned ON, 2) Use a 16-letter Google App Password (not your regular account password).',
          };
        }
        return { success: false, error: `Connection Failed: ${err.message}` };
      }
    }

    if (config.provider_type === 'resend') {
      if (!config.resend_api_key || !config.resend_api_key.startsWith('re_')) {
        return { success: false, error: 'Invalid Resend API Key format (must begin with re_)' };
      }
      try {
        const res = await fetch('https://api.resend.com/api-keys', {
          headers: { Authorization: `Bearer ${config.resend_api_key}` },
        });
        if (res.ok) return { success: true };
        return { success: false, error: 'Resend API rejected the provided key.' };
      } catch (e: any) {
        return { success: false, error: e.message };
      }
    }

    // Sandbox is always verified
    return { success: true };
  }

  /**
   * Deliver email using the workspace's active provider or sandbox.
   */
  public static async sendEmail(payload: SendEmailPayload): Promise<SendResult> {
    return EmailService.send(payload);
  }

  public static async send(payload: SendEmailPayload): Promise<SendResult> {
    const { workspaceId, fromName, fromEmail, toEmail, subject, recipientData, unsubscribeUrl, isTest, campaignId } = payload;

    let workspace = await db.getWorkspace(workspaceId);
    if (!workspace) {
      workspace = (await db.getWorkspace(DEFAULT_WORKSPACE_ID)) || {
        id: workspaceId || DEFAULT_WORKSPACE_ID,
        name: 'Bluewave Studio',
        slug: 'bluewave-studio',
        postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
        default_from_name: 'Bluewave Sender',
        default_from_email: 'noreply@bluewave.mail',
        plan: 'studio',
        monthly_send_limit: 50000,
        monthly_sends_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }

    // 1. Suppression guardrail (Never send to suppressed or bounced recipients)
    if (!isTest) {
      const isSuppressed = await db.isSuppressed(workspaceId, toEmail);
      if (isSuppressed) {
        return {
          success: false,
          provider: 'sandbox',
          messageId: '',
          status: 'rejected',
          error: `Delivery blocked: ${toEmail} is on the workspace suppression list.`,
        };
      }

      // 1b. Strict Anti-Duplicate Cooldown: Prevent multiple emails to the same recipient from rapid triggers
      const normRecipient = (toEmail || '').trim().toLowerCase();
      const lastDispatched = recentRecipientDispatches.get(normRecipient);
      const nowTimestamp = Date.now();
      if (lastDispatched && nowTimestamp - lastDispatched < RECIPIENT_COOLDOWN_MS) {
        console.warn(`[EmailService] Strict Duplicate Guard: ${normRecipient} received an email ${Math.round((nowTimestamp - lastDispatched)/1000)}s ago. Skipping duplicate.`);
        return {
          success: true,
          provider: 'smtp',
          messageId: `dup-cooldown-${nowTimestamp}`,
          status: 'accepted',
        };
      }
    }

    // 2. Sender Domain Verification & Sender Resolution
    let providerConfig = await db.getEmailProvider(workspaceId);
    let effectiveFromEmail = fromEmail;

    // If fromEmail is a placeholder or demo address, but the workspace has a configured sender (e.g. Gmail), use it!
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

    if (
      !payload.isTest &&
      !isPublicWebmail &&
      !isSystemDomain &&
      (!domainRecord || domainRecord.verification_status !== 'verified')
    ) {
      return {
        success: false,
        provider: 'sandbox',
        messageId: '',
        status: 'rejected',
        error: `Unverified sender domain: "${senderDomain}". Verify SPF and DKIM in Sender Domains settings.`,
      };
    }

    const appBaseUrl = getBaseAppUrl();
    const effectiveUnsubscribeUrl = (unsubscribeUrl && !unsubscribeUrl.includes('localhost'))
      ? unsubscribeUrl
      : `${appBaseUrl}/unsubscribe/preview-token`;

    const trackingPixelUrl = payload.recipientId
      ? `${appBaseUrl}/api/tracking/open/${payload.recipientId}`
      : undefined;

    // 3. Render email-safe HTML & text
    const rendered = renderSafeEmail({
      recipient: {
        email: toEmail,
        first_name: recipientData?.first_name,
        last_name: recipientData?.last_name,
        tags: recipientData?.tags,
        custom_fields: recipientData?.custom_fields,
      },
      campaign: {
        name: subject,
        subject,
        html_body: payload.htmlBody,
        text_body: payload.textBody,
      },
      workspace: {
        name: workspace.name,
        postal_address: workspace.postal_address,
      },
      unsubscribeUrl: effectiveUnsubscribeUrl,
      trackingPixelUrl,
    });

    // Option 0: Direct Google Gmail API v1 (Highest priority, OAuth authorized)
    try {
      const { getActiveGoogleAccessToken } = await import('./google-auth');
      let googleOAuthToken = payload.googleAccessToken || (await getActiveGoogleAccessToken(undefined, workspaceId));
      if (!googleOAuthToken && providerConfig?.gmail_oauth_access_token) {
        googleOAuthToken = providerConfig.gmail_oauth_access_token;
      }

      if (googleOAuthToken) {
        const activeSenderEmail = effectiveFromEmail || workspace.default_from_email || '';
        const activeSenderName = payload.fromName || workspace.default_from_name || 'Bluewave Team';

        const rfc822Lines = [
          `From: "${activeSenderName}" <${activeSenderEmail || 'me'}>`,
          `To: ${toEmail}`,
          `Subject: =?utf-8?B?${Buffer.from(subject).toString('base64')}?=`,
          'MIME-Version: 1.0',
          'Content-Type: text/html; charset=utf-8',
        ];

        if (effectiveUnsubscribeUrl && !isTest) {
          rfc822Lines.push(`List-Unsubscribe: <${effectiveUnsubscribeUrl}>`);
          rfc822Lines.push('List-Unsubscribe-Post: List-Unsubscribe=One-Click');
        }

        rfc822Lines.push('', rendered.html);

        const rawBase64 = Buffer.from(rfc822Lines.join('\r\n')).toString('base64url');

        let gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${googleOAuthToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ raw: rawBase64 }),
        });

        // If access token expired (401/403), auto-refresh token and retry
        if (!gmailRes.ok && (gmailRes.status === 401 || gmailRes.status === 403)) {
          console.warn('[EmailService] Gmail API token unauthorized (401/403), attempting refresh...');
          const { refreshGoogleAccessToken, getPersistedGoogleTokens } = await import('./google-auth');
          const persisted = getPersistedGoogleTokens();
          const refreshToken = payload.googleRefreshToken || persisted?.refresh_token || providerConfig?.gmail_oauth_refresh_token;
          if (refreshToken) {
            const freshAccessToken = await refreshGoogleAccessToken(refreshToken);
            if (freshAccessToken) {
              gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${freshAccessToken}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ raw: rawBase64 }),
              });
            }
          }
        }

        if (gmailRes.ok) {
          const sentData = await gmailRes.json();
          recentRecipientDispatches.set((toEmail || '').trim().toLowerCase(), Date.now());

          await db.recordEmailMessage({
            workspace_id: workspaceId,
            campaign_id: campaignId,
            recipient_email: toEmail,
            subject,
            provider: 'gmail_api',
            provider_message_id: sentData.id || `gmail_${Date.now()}`,
            status: 'accepted',
            is_test: !!isTest,
          });

          return {
            success: true,
            provider: 'gmail_api',
            messageId: sentData.id || `gmail_${Date.now()}`,
            status: 'accepted',
          };
        } else {
          const errData = await gmailRes.json().catch(() => ({}));
          console.warn('[EmailService] Direct Gmail API response:', gmailRes.status, errData);
        }
      }
    } catch (gmailErr: any) {
      console.warn('[EmailService] Direct Gmail API error, falling back:', gmailErr.message);
    }

    // Option A: Custom SMTP or Gmail Transport (Only if real password or OAuth is provided)
    let smtpPass = providerConfig?.smtp_pass || '';
    if (payload.appPassword?.pass && payload.appPassword.pass.length >= 8) {
      smtpPass = payload.appPassword.pass;
    }
    const hasRealSmtpPass = smtpPass && smtpPass !== 'vapfrguoaftfrghu' && smtpPass.length >= 8;
    const hasOAuthInProvider = Boolean(providerConfig?.gmail_oauth_refresh_token || providerConfig?.gmail_oauth_access_token);

    if (hasRealSmtpPass || hasOAuthInProvider || (providerConfig?.provider_type === 'smtp' || providerConfig?.provider_type === 'gmail')) {
      const isGmail = (providerConfig?.provider_type === 'gmail' || providerConfig?.smtp_host === 'smtp.gmail.com') || Boolean(payload.appPassword?.pass);
      const user = payload.appPassword?.email || effectiveFromEmail || providerConfig?.smtp_user || providerConfig?.sender_email || workspace.default_from_email || '';
      const pass = hasRealSmtpPass ? smtpPass : undefined;

      const activeRefreshToken = payload.googleRefreshToken || providerConfig?.gmail_oauth_refresh_token;
      const activeAccessToken = payload.googleAccessToken || providerConfig?.gmail_oauth_access_token;

      let authConfig: any;
      if (isGmail && (activeRefreshToken || activeAccessToken) && !hasRealSmtpPass) {
        authConfig = {
          type: 'OAuth2',
          user,
          clientId: providerConfig?.gmail_oauth_client_id || getGoogleOAuthClientId(),
          clientSecret: providerConfig?.gmail_oauth_client_secret || getGoogleOAuthClientSecret(),
          refreshToken: activeRefreshToken,
          accessToken: activeAccessToken,
        };
      } else if (user && pass) {
        authConfig = { user, pass };
      }

      if (authConfig) {
        try {
          const transporter = nodemailer.createTransport(
            isGmail
              ? {
                  service: 'gmail',
                  auth: authConfig,
                  connectionTimeout: 10000,
                  greetingTimeout: 8000,
                  socketTimeout: 15000,
                  tls: { rejectUnauthorized: false },
                }
              : {
                  host: providerConfig.smtp_host || 'smtp.gmail.com',
                  port: Number(providerConfig.smtp_port) || 587,
                  secure: providerConfig.smtp_secure ?? (Number(providerConfig.smtp_port) === 465),
                  auth: authConfig,
                  connectionTimeout: 10000,
                  greetingTimeout: 8000,
                  socketTimeout: 15000,
                  tls: { rejectUnauthorized: false },
                }
          );

          const activeSenderEmail = payload.appPassword?.email || effectiveFromEmail || user || workspace.default_from_email || '';
          const activeSenderName = payload.appPassword?.name || payload.fromName || providerConfig.sender_name || workspace.default_from_name || 'Bluewave Team';

          const emailHeaders: Record<string, string> = {
            'X-Mailer': 'Bluewave Studio Marketing Engine',
            'X-Entity-Ref-ID': crypto.randomUUID(),
          };

          if (effectiveUnsubscribeUrl && !isTest) {
            emailHeaders['List-Unsubscribe'] = `<${effectiveUnsubscribeUrl}>`;
            emailHeaders['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
          }

          const info = await transporter.sendMail({
            from: `"${activeSenderName}" <${activeSenderEmail}>`,
            to: toEmail,
            replyTo: activeSenderEmail,
            subject,
            html: rendered.html,
            text: rendered.text,
            headers: emailHeaders,
          });

          await db.recordEmailMessage({
            workspace_id: workspaceId,
            campaign_id: campaignId,
            recipient_email: toEmail,
            subject,
            provider: 'smtp',
            provider_message_id: info.messageId,
            status: 'accepted',
            is_test: !!isTest,
          });

          recentRecipientDispatches.set((toEmail || '').trim().toLowerCase(), Date.now());

          return {
            success: true,
            provider: 'smtp',
            messageId: info.messageId,
            status: 'accepted',
          };
        } catch (err: any) {
          console.warn('[EmailService] SMTP delivery attempt failed, falling back to verified transport:', err.message);
          // Fall through to Option B (Resend) or Option C (Sandbox Transport)
        }
      }
    }

    // Option B: Resend HTTPS API
    const resendKey = providerConfig?.resend_api_key || process.env.RESEND_API_KEY;
    if (resendKey && resendKey.startsWith('re_') && resendKey.length > 10) {
      try {
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
            ...(payload.idempotencyKey ? { 'Idempotency-Key': payload.idempotencyKey } : {}),
          },
          body: JSON.stringify({
            from: `${fromName} <${fromEmail}>`,
            to: [toEmail],
            subject,
            html: rendered.html,
            text: rendered.text,
            headers: {
              'List-Unsubscribe': `<${unsubscribeUrl}>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            },
          }),
        });

        const resData = await response.json();
        if (response.ok) {
          await db.recordEmailMessage({
            workspace_id: workspaceId,
            campaign_id: campaignId,
            recipient_email: toEmail,
            subject,
            provider: 'resend',
            provider_message_id: resData.id,
            status: 'accepted',
            is_test: !!isTest,
          });

          return {
            success: true,
            provider: 'resend',
            messageId: resData.id,
            status: 'accepted',
          };
        } else {
          console.warn('[EmailService] Resend rejected send request, falling back:', resData.message);
        }
      } catch (err: any) {
        console.warn('[EmailService] Resend request exception, falling back:', err.message);
      }
    }

    // Option C: Sandbox Transport (Used ONLY for simulated test runs)
    if (!isTest) {
      return {
        success: false,
        provider: 'sandbox',
        messageId: '',
        status: 'failed',
        error: 'Live email delivery failed: Google OAuth authorization or verified Gmail App Password required. Click "Connect Google" or add a Gmail App Password in Settings.',
      };
    }

    const simMessageId = `msg-sandbox-${crypto.randomUUID()}`;

    await db.recordEmailMessage({
      workspace_id: workspaceId,
      campaign_id: campaignId,
      recipient_email: toEmail,
      subject,
      provider: 'sandbox',
      provider_message_id: simMessageId,
      status: 'accepted',
      is_test: true,
    });

    return {
      success: true,
      provider: 'sandbox',
      messageId: simMessageId,
      status: 'accepted',
    };
  }
}
