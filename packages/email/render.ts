// Email HTML & Plaintext Rendering Engine with CAN-SPAM / GDPR Compliance
import { personalize, PersonalizeContext } from './personalize';

export interface RenderEmailOptions {
  recipient: {
    first_name?: string;
    last_name?: string;
    email: string;
    tags?: string[];
    custom_fields?: Record<string, any>;
  };
  campaign: {
    name: string;
    subject: string;
    preview_text?: string;
    html_body: string;
    text_body?: string;
  };
  workspace: {
    name: string;
    postal_address: string;
  };
  unsubscribeUrl: string;
  trackingPixelUrl?: string;
}

/**
 * Renders production-safe, responsive, email-client-compatible HTML email
 * with mandatory CAN-SPAM physical address, List-Unsubscribe footer,
 * preheader preview text, and optional open tracking pixel.
 */
export function renderSafeEmail(options: RenderEmailOptions): { html: string; text: string } {
  const { recipient, campaign, workspace, unsubscribeUrl, trackingPixelUrl } = options;

  const context: PersonalizeContext = {
    first_name: recipient.first_name,
    last_name: recipient.last_name,
    email: recipient.email,
    tags: recipient.tags,
    custom_fields: recipient.custom_fields,
    unsubscribe_url: unsubscribeUrl,
    postal_address: workspace.postal_address || 'Bluewave HQ, 100 Enterprise Way, San Francisco, CA 94107',
    campaign_name: campaign.name,
  };

  const personalizedSubject = personalize(campaign.subject, context);
  const personalizedHtmlBody = personalize(campaign.html_body, context);
  const personalizedTextBody = campaign.text_body ? personalize(campaign.text_body, context) : '';

  const previewSnippet = campaign.preview_text
    ? `<div style="display:none;font-size:1px;color:#333333;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">
        ${personalize(campaign.preview_text, context)}
        &nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
      </div>`
    : '';

  const trackingPixel = trackingPixelUrl
    ? `<img src="${trackingPixelUrl}" width="1" height="1" alt="" style="display:none;border:none;" />`
    : '';

  const fullHtml = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(personalizedSubject)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0; padding: 0; width: 100% !important; background-color: #f7faff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    @media screen and (max-width: 600px) {
      .container { width: 100% !important; padding: 16px !important; }
      .mobile-stack { display: block !important; width: 100% !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f7faff; color: #14284b;">
  ${previewSnippet}
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f7faff;">
    <tr>
      <td align="center" style="padding: 30px 15px;">
        <table class="container" role="presentation" border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: #ffffff; border-radius: 16px; border: 1px solid #e5ebf4; box-shadow: 0 10px 35px rgba(30, 74, 142, 0.05); overflow: hidden;">
          <!-- Brand Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #071c44 0%, #155dfc 100%); padding: 24px 32px; text-align: left;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td>
                    <span style="display: inline-block; width: 28px; height: 28px; line-height: 28px; text-align: center; background: rgba(255,255,255,0.2); border-radius: 8px; color: #ffffff; font-weight: bold; font-size: 16px; margin-right: 8px;">✦</span>
                    <span style="color: #ffffff; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">${escapeHtml(workspace.name)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Email Content Body -->
          <tr>
            <td style="padding: 36px 32px; font-size: 15px; line-height: 1.7; color: #14284b;">
              ${personalizedHtmlBody}
            </td>
          </tr>

          <!-- CAN-SPAM & GDPR Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #f8faff; border-top: 1px solid #edf2fa; font-size: 12px; line-height: 1.6; color: #667895; text-align: center;">
              <p style="margin: 0 0 10px 0;">
                You are receiving this email because you subscribed to updates from <strong>${escapeHtml(workspace.name)}</strong>.
              </p>
              <p style="margin: 0 0 12px 0;">
                ${escapeHtml(context.postal_address || '')}
              </p>
              <p style="margin: 0;">
                <a href="${escapeHtml(unsubscribeUrl)}" style="color: #155dfc; text-decoration: underline; font-weight: 600;">Unsubscribe instantly</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(unsubscribeUrl)}#preferences" style="color: #667895; text-decoration: none;">Manage preferences</a>
              </p>
            </td>
          </tr>
        </table>
        ${trackingPixel}
      </td>
    </tr>
  </table>
</body>
</html>`;

  const fallbackText = personalizedTextBody || stripHtml(personalizedHtmlBody);
  const fullText = `${fallbackText}\n\n---\nSent by ${workspace.name}\n${context.postal_address}\nTo unsubscribe: ${unsubscribeUrl}`;

  return { html: fullHtml, text: fullText };
}

function escapeHtml(str: string): string {
  return str.replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m] || m));
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}
