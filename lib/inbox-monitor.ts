// Incoming Email Monitoring & Intent Classification Engine for Bluewave
import { db } from './db';
import { classifyIncomingReply, ReplyClassification } from './gemini';
import { saveSheetRowUpdate } from './google-sheets';
import { getKolkataTime } from './workflow-engine';

export interface IncomingReplyPayload {
  fromEmail: string;
  fromName?: string;
  subject: string;
  bodyText: string;
  messageId?: string;
  inReplyTo?: string;
  timestamp?: string;
  spreadsheetId?: string;
}

export interface MonitoredReplyResult {
  leadEmail: string;
  leadName?: string;
  campaignId?: string;
  classification: ReplyClassification;
  summary: string;
  isOutOfOffice: boolean;
  followUpsCancelled: boolean;
  updatedSheet: boolean;
  timestamp: string;
}

// In-memory persistent reply audit log
const monitoredRepliesStore: MonitoredReplyResult[] = [];

export function getMonitoredReplies(): MonitoredReplyResult[] {
  return [...monitoredRepliesStore].reverse();
}

/**
 * Ingests an incoming email reply, analyzes customer intent with Gemini AI,
 * updates Google Sheets, and automatically halts further automated follow-ups.
 */
export async function processIncomingReply(
  payload: IncomingReplyPayload,
  workspaceId: string
): Promise<MonitoredReplyResult> {
  const { fromEmail, fromName, subject, bodyText, spreadsheetId } = payload;
  const cleanEmail = fromEmail.trim().toLowerCase();

  // 1. Analyze customer intent with Gemini AI
  const analysis = await classifyIncomingReply(bodyText, subject);

  // 2. Determine whether follow-ups should be halted
  // If customer replied with real intent or unsubscribed, cancel pending follow-ups!
  const shouldCancelFollowUps =
    !analysis.isOutOfOffice &&
    analysis.classification !== 'UNKNOWN';

  // 3. Update Google Sheets synchronization state
  const targetSpreadsheetId = spreadsheetId || '';
  if (!targetSpreadsheetId) return false;

  const updateFields: any = {
    replyStatus: analysis.isOutOfOffice ? 'OUT OF OFFICE' : 'REPLIED',
    leadStatus: analysis.classification,
    aiSummary: `${analysis.summary} (Action: ${analysis.recommendedAction})`,
  };

  if (shouldCancelFollowUps) {
    updateFields.followUp1Status = 'CANCELLED (REPLIED)';
    updateFields.followUp2Status = 'CANCELLED (REPLIED)';
    updateFields.followUp3Status = 'CANCELLED (REPLIED)';
  }

  saveSheetRowUpdate(targetSpreadsheetId, cleanEmail, updateFields);

  // 4. Update CRM contact if present in database
  try {
    const contact = await db.getContactByEmail(cleanEmail, workspaceId);
    if (contact) {
      const existingCustom = contact.custom_fields || {};
      await db.updateContact(contact.id, workspaceId, {
        custom_fields: {
          ...existingCustom,
          lead_status: analysis.classification,
          ai_intent_summary: analysis.summary,
          last_reply_at: new Date().toISOString(),
        },
      });

      if (analysis.classification === 'UNSUBSCRIBE') {
        await db.unsubscribeContact(cleanEmail, workspaceId, 'Lead requested unsubscribe via email reply');
      }
    }
  } catch (dbErr) {
    console.warn('[Inbox Monitor] CRM contact update notice:', dbErr);
  }

  const result: MonitoredReplyResult = {
    leadEmail: cleanEmail,
    leadName: fromName || cleanEmail.split('@')[0],
    classification: analysis.classification,
    summary: analysis.summary,
    isOutOfOffice: analysis.isOutOfOffice,
    followUpsCancelled: shouldCancelFollowUps,
    updatedSheet: true,
    timestamp: `${getKolkataTime()} IST`,
  };

  monitoredRepliesStore.push(result);

  return result;
}
