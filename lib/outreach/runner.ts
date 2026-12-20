// Autonomous AI Google Sheets Email Outreach Engine Runner
// Implements continuous 10-second recurring ticks, atomic lead claiming, Gemini personalization, Gmail dispatch, and Google Sheet sync.

import { outreachStore } from './store';
import { OutreachTickResult, OutreachContact } from './types';
import { db, DEFAULT_WORKSPACE_ID } from '../db';
import { EmailService } from '../email-service';
import {
  fetchGoogleSheetCSV,
  parseSheetRows,
  extractSpreadsheetId,
  saveSheetRowUpdate,
  updateGoogleSheetViaOAuth,
  getColumnLetterForHeader,
} from '../google-sheets';
import { refreshGoogleAccessToken } from '../google-auth';
import { GoogleGenAI } from '@google/genai';

export class OutreachRunner {
  private static isTickRunning = false;

  /**
   * Executes a single atomic tick for the given workflow / campaign.
   * Enforces:
   * 1. 10s pacing gap between sends
   * 2. Ingests new rows from Google Sheets
   * 3. Claims exactly ONE contact atomically
   * 4. Personalized Gemini generation
   * 5. Gmail dispatch or Draft creation
   * 6. Google Sheets update with database single-source-of-truth reliability
   */
  public static async runTick(
    workflowId: string = 'flow-ai-sheets-outreach',
    options?: {
      campaignId?: string;
      senderEmail?: string;
      allowRealSend?: boolean;
      force?: boolean;
      testRecipientOverride?: string;
      googleAccessToken?: string;
      googleRefreshToken?: string;
      appPassword?: { email?: string; pass?: string; name?: string };
    }
  ): Promise<OutreachTickResult> {
    if (this.isTickRunning && !options?.force) {
      return {
        executed: false,
        reason: 'Tick already in progress',
      };
    }

    this.isTickRunning = true;
    const startMs = Date.now();

    try {
      // 1. Load Workflow Definition
      const flow = await db.getAutomationFlow(workflowId);
      if (!flow) {
        return { executed: false, reason: `Workflow ${workflowId} not found` };
      }

      if (flow.status !== 'active' && !options?.force) {
        return { executed: false, reason: `Workflow ${workflowId} is ${flow.status} (paused)` };
      }

      // 2. Load or Initialize Campaign
      const targetCampId = options?.campaignId || `camp-${workflowId}`;
      let campaign = outreachStore.getCampaign(targetCampId) || outreachStore.getCampaignByWorkflowId(workflowId);
      if (!campaign) {
        campaign = outreachStore.upsertCampaign({
          id: targetCampId,
          workflow_id: workflowId,
          sender_connection_id: 'conn-default',
          campaign_status: 'active',
          approval_status: 'approved',
          min_send_interval_ms: 10000,
          next_allowed_send_at: new Date(Date.now() - 15000).toISOString(),
          daily_send_limit: 100,
          sent_today: 0,
          email_prompt: 'Draft high-value personalized B2B outreach focusing on scalability and revenue growth.',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
      }

      if (campaign.campaign_status !== 'active' && !options?.force) {
        return { executed: false, reason: 'Campaign is inactive or paused' };
      }

      // 3. Pacing Interval Check (Must be >= 10s since previous send submission)
      const now = Date.now();
      const nextAllowedMs = campaign.next_allowed_send_at
        ? new Date(campaign.next_allowed_send_at).getTime()
        : 0;

      if (!options?.force && now < nextAllowedMs) {
        const remainingSec = Math.ceil((nextAllowedMs - now) / 1000);
        return {
          executed: false,
          reason: `Pacing cooldown: waiting ${remainingSec}s before next send`,
        };
      }

      // 4. Ingest New Spreadsheet Rows
      const sheetUrl =
        (flow.trigger_config as any)?.spreadsheet_url ||
        (flow.trigger_config as any)?.sheetUrl ||
        flow.graph?.nodes?.find((n: any) => n.data?.type === 'google_sheets')?.data?.config?.sheetUrl ||
        '';

      let spreadsheetId = extractSpreadsheetId(sheetUrl);
      let latestSheetHeaders: string[] = [];

      if (!spreadsheetId) {
        return {
          executed: false,
          reason: 'No Google Sheet connected. Please configure your Google Sheet URL.',
        };
      }
        try {
          const sheetResult = await fetchGoogleSheetCSV(spreadsheetId, '0');
          const csvContent = typeof sheetResult === 'string' ? sheetResult : sheetResult.csvText;
          const { rows, headers } = parseSheetRows(csvContent, spreadsheetId);
          latestSheetHeaders = headers || [];

          const rawContacts = rows.map((r) => {
            const rowData = r.raw || {};
            const email =
              rowData['Mail ID'] ||
              rowData['mail id'] ||
              rowData['email'] ||
              rowData['Email'] ||
              '';
            const name =
              rowData['Name'] ||
              rowData['name'] ||
              rowData['Contact Name'] ||
              '';
            const company =
              rowData['Company'] ||
              rowData['company'] ||
              rowData['Organization'] ||
              name ||
              '';
            const info =
              rowData['info'] ||
              rowData['Info'] ||
              rowData['Business Information'] ||
              rowData['business information'] ||
              rowData['Service'] ||
              rowData['service'] ||
              '';
            const website =
              rowData['Website'] ||
              rowData['website'] ||
              rowData['URL'] ||
              '';
            const existingStatus =
              rowData['Sent'] ||
              rowData['sent'] ||
              rowData['SENT'] ||
              rowData['Status'] ||
              rowData['status'] ||
              rowData['Initial Email Status'] ||
              '';

            return {
              email,
              name,
              company,
              info,
              website,
              sourceRow: r.rowIndex,
              existingStatus,
            };
          });

          outreachStore.ingestContactsFromSheet(campaign.id, rawContacts);
        } catch (sheetFetchErr: any) {
          console.warn('[OutreachRunner] Sheet sync warning:', sheetFetchErr.message);
          try {
            const publicUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=0`;
            const rawRes = await fetch(publicUrl, {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BluewaveAutomation/2.0' },
              cache: 'no-store',
            });
            if (rawRes.ok) {
              const rawCsv = await rawRes.text();
              const { rows } = parseSheetRows(rawCsv, spreadsheetId);
              const rawContacts = rows.map((r) => {
                const rowData = r.raw || {};
                return {
                  email: rowData['Mail ID'] || rowData['mail id'] || rowData['email'] || rowData['Email'] || '',
                  name: rowData['Name'] || rowData['name'] || rowData['Contact Name'] || '',
                  company: rowData['Company'] || rowData['company'] || rowData['Organization'] || '',
                  info: rowData['info'] || rowData['Info'] || rowData['Business Information'] || '',
                  website: rowData['Website'] || rowData['website'] || rowData['URL'] || '',
                  sourceRow: r.rowIndex,
                  existingStatus: rowData['Sent'] || rowData['sent'] || rowData['SENT'] || rowData['Status'] || '',
                };
              });
              outreachStore.ingestContactsFromSheet(campaign.id, rawContacts);
            }
          } catch (fbErr: any) {
            console.warn('[OutreachRunner] Fallback sheet sync warning:', fbErr.message);
          }
        }

      // 5. ATOMIC CLAIM: Pick exactly ONE contact with status = 'PENDING'
      const claimedContact = outreachStore.claimNextEligibleContact(campaign.id);
      if (!claimedContact) {
        return {
          executed: false,
          reason: 'No eligible pending contacts remaining in sheet',
        };
      }

      // 6. Gemini AI Personalization (hyper-personalized around lead's specific `info`)
      const targetEmail =
        options?.testRecipientOverride || claimedContact.normalized_email;

      // Strict Anti-Duplicate Guardrail: Never send multiple emails to the same recipient
      if (outreachStore.hasSentToEmail(campaign.id, targetEmail)) {
        outreachStore.updateContact(claimedContact.id, {
          status: 'SENT',
          error_message: 'Duplicate send prevented: Email already received message',
        });
        return {
          executed: false,
          reason: `Duplicate send prevented: ${targetEmail} already received an email in this campaign`,
        };
      }
      const targetName = claimedContact.name || targetEmail.split('@')[0];
      const targetCompany = claimedContact.company || claimedContact.name || 'your business';
      const targetInfo = claimedContact.info || 'digital services and growth';

      let generatedSubject = '';
      let generatedBody = '';
      let tokensUsed = 0;

      const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
      if (apiKey) {
        try {
          const aiClient = new GoogleGenAI({ apiKey });
          const prompt = `Write a high-converting, personalized cold email from Bluewave for:
Recipient Name: ${targetName}
Recipient Business / Brand: ${targetCompany}
Recipient Email: ${targetEmail}
Their Specialized Area / Offering (from info column): "${targetInfo}"
Website: ${claimedContact.website || 'N/A'}

CRITICAL RULES:
1. The lead's specialty is "${targetInfo}". The subject line and body MUST center directly on "${targetInfo}".
2. Subject line must be punchy and personalized (under 7 words), e.g. "Accelerating ${targetInfo} for ${targetName}" or "Regarding ${targetInfo} — ${targetName}".
3. Body must address their work in ${targetInfo} directly without inventing fake facts. Keep under 110 words.
4. Professional, warm tone. Include a clear, frictionless call to action for a 5-minute chat.
5. Return JSON format with exact keys: "subject" and "body" (HTML formatted body).`;

          const response = await aiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: {
              temperature: 0.7,
              responseMimeType: 'application/json',
            },
          });

          const textOutput = response.text || '';
          try {
            const parsed = JSON.parse(textOutput);
            generatedSubject = parsed.subject || '';
            generatedBody = parsed.body || '';
          } catch {
            const lines = textOutput.split('\n').filter(Boolean);
            generatedSubject = lines[0]?.replace(/^Subject:\s*/i, '') || `Regarding ${targetInfo} for ${targetName}`;
            generatedBody = lines.slice(1).join('\n') || textOutput;
          }
          tokensUsed = response.usageMetadata?.totalTokenCount || 110;
        } catch (aiErr: any) {
          console.warn('[OutreachRunner] Gemini API fallback:', aiErr.message);
        }
      }

      if (!generatedSubject || !generatedBody) {
        generatedSubject = `Accelerating ${targetInfo} for ${targetName}`;
        generatedBody = `<p>Hi <strong>${targetName}</strong>,</p>
<p>I reviewed your specialization in <strong>${targetInfo}</strong> at <strong>${targetCompany}</strong> and wanted to reach out directly.</p>
<p>At Bluewave, we partner with teams focused on <strong>${targetInfo}</strong> to help automate high-intent client acquisition and scale email campaigns with 99.4% inbox deliverability.</p>
<p>Would you have 5 minutes this Thursday for a brief chat on how we could help scale your <strong>${targetInfo}</strong> pipeline?</p>
<p>Best regards,<br/><strong>Bluewave Outreach Team</strong></p>`;
      }

      // Record Generated Email
      const emailRecord = outreachStore.recordGeneratedEmail({
        id: `gen_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        contact_id: claimedContact.id,
        campaign_id: campaign.id,
        recipient_email: targetEmail,
        subject: generatedSubject,
        body_html: generatedBody,
        model_version: 'gemini-2.5-flash',
        tokens_used: tokensUsed,
        created_at: new Date().toISOString(),
      });

      // 7. Check Approval Status: Draft Mode vs Approved Mode
      const isApproved = campaign.approval_status === 'approved' || options?.allowRealSend;

      if (!isApproved) {
        // DRAFT MODE: Do not send to recipient; save as draft
        outreachStore.updateContact(claimedContact.id, {
          status: 'DRAFT',
          subject: generatedSubject,
          error_message: null,
        });

        // Also update local spreadsheet cache
        if (spreadsheetId) {
          saveSheetRowUpdate(spreadsheetId, claimedContact.normalized_email, {
            initialEmailStatus: 'DRAFT',
            initialEmailDate: new Date().toISOString(),
          });
        }

        return {
          executed: true,
          contact: { ...claimedContact, status: 'DRAFT', subject: generatedSubject },
          mode: 'draft',
          subject: generatedSubject,
        };
      }

      // 8. SEND MODE (Gmail API Dispatch)
      const { getActiveGoogleAccessToken, refreshGoogleAccessToken } = await import('../google-auth');
      let activeAccessToken = options?.googleAccessToken || (await getActiveGoogleAccessToken());
      if (!activeAccessToken && options?.googleRefreshToken) {
        activeAccessToken = await refreshGoogleAccessToken(options.googleRefreshToken);
      }
      const providerConfig = await db.getEmailProvider(DEFAULT_WORKSPACE_ID);
      if (!activeAccessToken && providerConfig?.gmail_oauth_refresh_token) {
        activeAccessToken = await refreshGoogleAccessToken(providerConfig.gmail_oauth_refresh_token);
      }

      // Fallback: search all configured providers across workspaces for a valid Google OAuth token
      if (!activeAccessToken) {
        try {
          const allProviders = await db.getEmailProviders();
          for (const prov of allProviders) {
            if (prov.gmail_oauth_access_token) {
              activeAccessToken = prov.gmail_oauth_access_token;
              break;
            }
            if (prov.gmail_oauth_refresh_token) {
              activeAccessToken = await refreshGoogleAccessToken(prov.gmail_oauth_refresh_token);
              if (activeAccessToken) break;
            }
          }
        } catch (_) {}
      }

      const hasRealSmtp = Boolean(
        (options?.appPassword?.pass && options.appPassword.pass.length >= 8) ||
        (providerConfig?.smtp_pass &&
        providerConfig.smtp_pass !== 'vapfrguoaftfrghu' &&
        providerConfig.smtp_pass.length >= 8)
      );
      const hasResend = Boolean(
        (providerConfig?.resend_api_key || process.env.RESEND_API_KEY) &&
        (providerConfig?.resend_api_key || process.env.RESEND_API_KEY)!.startsWith('re_')
      );

      // Require real delivery mechanism: never silently fake sends when user expects live outreach
      if (!activeAccessToken && !hasRealSmtp && !hasResend) {
        outreachStore.updateContact(claimedContact.id, {
          status: 'PENDING',
          processing_started_at: null,
          error_message: 'Waiting for Google account authorization to send real emails and update Google Sheet.',
        });
        return {
          executed: false,
          needsAuth: true,
          reason: 'Google authorization required. Please click "Connect Google (All Sheets)" to grant Gmail and Google Sheets access.',
          authUrl: '/api/auth/google?returnTo=/automations/flow-ai-sheets-outreach/builder',
        };
      }

      const workspace = await db.getWorkspace(DEFAULT_WORKSPACE_ID);
      const gmailNode = flow.graph?.nodes?.find((n: any) => n.data?.type === 'gmail');
      const configuredSender = options?.senderEmail || gmailNode?.data?.config?.senderEmail;
      const senderEmail = options?.appPassword?.email || configuredSender || providerConfig?.sender_email || providerConfig?.smtp_user || workspace?.default_from_email || '';
      const senderName = options?.appPassword?.name || gmailNode?.data?.config?.senderName || providerConfig?.sender_name || workspace?.default_from_name || 'Bluewave Outreach';

      const sendResult = await EmailService.send({
        workspaceId: DEFAULT_WORKSPACE_ID,
        fromName: senderName,
        fromEmail: senderEmail,
        toEmail: targetEmail,
        subject: generatedSubject,
        htmlBody: generatedBody,
        unsubscribeUrl: 'https://bluewavw.vercel.app/unsubscribe/preview',
        isTest: false,
        googleAccessToken: activeAccessToken || options?.googleAccessToken,
        googleRefreshToken: options?.googleRefreshToken,
        appPassword: options?.appPassword,
        recipientData: {
          first_name: targetName,
          company: targetCompany,
        },
      });

      const attemptRecord = outreachStore.recordSendAttempt({
        id: `att_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        contact_id: claimedContact.id,
        campaign_id: campaign.id,
        gmail_message_id: sendResult.messageId || null,
        status: sendResult.success ? 'DELIVERED' : 'BOUNCED',
        error_message: sendResult.error || null,
        attempted_at: new Date().toISOString(),
      });

      if (sendResult.success) {
        const sentAt = new Date().toISOString();

        // 9. Database is the Source of Truth: update status to SENT immediately
        outreachStore.updateContact(claimedContact.id, {
          status: 'SENT',
          sent_at: sentAt,
          gmail_message_id: sendResult.messageId || `msg_${Date.now()}`,
          subject: generatedSubject,
          error_message: null,
          sync_status: 'SYNC_PENDING',
        });

        // Enforce 10-second pacing interval between successful send submissions
        const minGapMs = Math.max(10000, campaign.min_send_interval_ms || 10000);
        outreachStore.updateCampaign(campaign.id, {
          sent_today: (campaign.sent_today || 0) + 1,
          next_allowed_send_at: new Date(Date.now() + minGapMs).toISOString(),
        });

        // 10. Update Google Sheet
        let sheetSyncSuccess = false;
        if (spreadsheetId) {
          try {
            // Local sync cache update (immediate single source of truth)
            saveSheetRowUpdate(spreadsheetId, claimedContact.normalized_email, {
              initialEmailStatus: 'SENT',
              sentStatus: 'SENT',
              leadStatus: 'SENT',
              initialEmailDate: sentAt,
            });

            // If OAuth access token or refresh token is available, update remote Google Sheet
            const { getActiveGoogleAccessToken, refreshGoogleAccessToken } = await import('../google-auth');
            let activeAccessToken = options?.googleAccessToken || (await getActiveGoogleAccessToken());
            if (!activeAccessToken && options?.googleRefreshToken) {
              activeAccessToken = await refreshGoogleAccessToken(options.googleRefreshToken);
            }
            if (!activeAccessToken && providerConfig?.gmail_oauth_refresh_token) {
              activeAccessToken = await refreshGoogleAccessToken(providerConfig.gmail_oauth_refresh_token);
            }

            // Fallback: search all configured providers across workspaces for a valid Google OAuth token
            if (!activeAccessToken) {
              try {
                const allProviders = await db.getEmailProviders();
                for (const prov of allProviders) {
                  if (prov.gmail_oauth_access_token) {
                    activeAccessToken = prov.gmail_oauth_access_token;
                    break;
                  }
                  if (prov.gmail_oauth_refresh_token) {
                    activeAccessToken = await refreshGoogleAccessToken(prov.gmail_oauth_refresh_token);
                    if (activeAccessToken) break;
                  }
                }
              } catch (_) {}
            }

            if (activeAccessToken) {
              const rowIdx = (claimedContact.source_row_reference && claimedContact.source_row_reference >= 2)
                ? claimedContact.source_row_reference
                : 2;
              const sentColLetter = getColumnLetterForHeader(latestSheetHeaders, 'Sent', 'C');
              
              // 1. Attempt Sheet1! prefix (most standard for Google Docs Sheets)
              let updateRes = await updateGoogleSheetViaOAuth(
                activeAccessToken,
                spreadsheetId,
                `Sheet1!${sentColLetter}${rowIdx}`,
                [['SENT']]
              );

              // 2. Fallback to bare cell update (e.g. C2)
              if (!updateRes.success) {
                updateRes = await updateGoogleSheetViaOAuth(
                  activeAccessToken,
                  spreadsheetId,
                  `${sentColLetter}${rowIdx}`,
                  [['SENT']]
                );
              }

              if (updateRes.success) {
                console.log(`[OutreachRunner] Successfully synced SENT to Google Sheet ${spreadsheetId} ${sentColLetter}${rowIdx}`);
              } else {
                console.warn(`[OutreachRunner] Remote Google Sheet cell update warning: ${updateRes.error}`);
              }
            }
            sheetSyncSuccess = true;
          } catch (syncErr: any) {
            console.warn('[OutreachRunner] Google Sheets sync error (DB retains SENT truth):', syncErr.message);
          }
        }

        if (sheetSyncSuccess) {
          outreachStore.updateContact(claimedContact.id, { sync_status: 'SYNCED' });
        }

        return {
          executed: true,
          mode: 'sent',
          contact: {
            ...claimedContact,
            status: 'SENT',
            sent_at: sentAt,
            gmail_message_id: sendResult.messageId,
          },
          messageId: sendResult.messageId,
          subject: generatedSubject,
        };
      } else {
        // Send Failed
        const isAuthError = Boolean(
          sendResult.error?.includes('unauthorized') ||
          sendResult.error?.includes('401') ||
          sendResult.error?.includes('UNAUTHENTICATED') ||
          sendResult.error?.includes('authorization') ||
          sendResult.error?.includes('BadCredentials')
        );

        outreachStore.updateContact(claimedContact.id, {
          status: isAuthError ? 'PENDING' : 'FAILED',
          processing_started_at: null,
          error_message: sendResult.error || 'Gmail dispatch failed',
        });

        return {
          executed: false,
          needsAuth: isAuthError,
          mode: 'failed',
          contact: { ...claimedContact, status: isAuthError ? 'PENDING' : 'FAILED' },
          error: sendResult.error || 'Gmail dispatch failed',
          reason: isAuthError ? 'Google authorization required. Please click "Connect Google (All Sheets)" to authorize Gmail.' : undefined,
          authUrl: isAuthError ? '/api/auth/google?returnTo=/automations/flow-ai-sheets-outreach/builder' : undefined,
        };
      }
    } catch (err: any) {
      console.error('[OutreachRunner] Fatal tick exception:', err);
      return { executed: false, error: err.message };
    } finally {
      this.isTickRunning = false;
    }
  }

  /**
   * Ticks all active workflows across the system.
   * Called by background workers or schedulers every 10 seconds.
   */
  public static async tickAllActiveWorkflows(): Promise<OutreachTickResult[]> {
    try {
      const flows = await db.getAutomationFlows(DEFAULT_WORKSPACE_ID);
      const activeFlows = flows.filter((f) => f.status === 'active');
      const results: OutreachTickResult[] = [];

      for (const flow of activeFlows) {
        const res = await this.runTick(flow.id);
        results.push(res);
      }
      return results;
    } catch (e: any) {
      console.error('[OutreachRunner] Error ticking active workflows:', e);
      return [];
    }
  }
}
