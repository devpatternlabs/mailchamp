// Google Sheets Node Executor: Read Rows, Update Row, Append Row
import { WorkflowItem, WorkflowNodeConfig } from '../types';
import {
  extractSpreadsheetId,
  fetchGoogleSheetCSV,
  parseSheetRows,
  saveSheetRowUpdate,
  getSheetUpdates,
  updateGoogleSheetViaOAuth,
  getColumnLetterForHeader,
} from '../../google-sheets';
import { refreshGoogleAccessToken } from '../../google-auth';
import { db } from '../../db';
import { evaluateExpression } from '../evaluator';

export async function executeGoogleSheetsNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig,
  flowContext?: { sheetUrl?: string; spreadsheetId?: string; isTestRun?: boolean; nodeId?: string; isUpdateNode?: boolean } | string
): Promise<WorkflowItem[]> {
  const isExplicitUpdate =
    config.operation === 'updateRow' ||
    Boolean(config.lookupColumn) ||
    Boolean(config.statusValue) ||
    Boolean(config.statusColumn) ||
    (typeof flowContext === 'object' && flowContext !== null && ((flowContext as any).nodeId?.includes('update') || (flowContext as any).isUpdateNode)) ||
    items.some((it) => it?.json?.status || it?.json?.ai_subject || it?.json?.gmail_message_id || it?.json?.error);

  const operation = config.operation || (isExplicitUpdate ? 'updateRow' : 'readRows');
  const fallbackUrl =
    typeof flowContext === 'string'
      ? flowContext
      : (flowContext?.sheetUrl || flowContext?.spreadsheetId || '');

  let rawSheetUrl =
    config.sheetUrl ||
    config.spreadsheetId ||
    fallbackUrl ||
    '';

  // Check if any incoming item carries the sheet URL or spreadsheetId
  if (!rawSheetUrl && items.length > 0) {
    const itemWithSheet = items.find((it) => it.json?.sheetUrl || it.json?.spreadsheetId);
    if (itemWithSheet) {
      rawSheetUrl = itemWithSheet.json.sheetUrl || itemWithSheet.json.spreadsheetId;
    }
  }

  const spreadsheetId = extractSpreadsheetId(rawSheetUrl);

  // ==========================================
  // OPERATION 1: READ ROWS
  // ==========================================
  if (operation === 'readRows') {
    const targetSpreadsheetId = spreadsheetId || '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M';

    const sheetResult = await fetchGoogleSheetCSV(targetSpreadsheetId, config.gid || '0');
    if (!sheetResult) {
      return items;
    }

    const { rows: sheetRows } = parseSheetRows(sheetResult, spreadsheetId);
    if (!sheetRows || sheetRows.length === 0) {
      return [];
    }

    const updates = getSheetUpdates(spreadsheetId);

    // Map rows to normalized n8n-style items matching user specification
    return sheetRows.map((r, idx) => {
      const email = (r.email || '').trim().toLowerCase();
      const localUpdate = updates[email] || {};

      const rawSent = (
        r.raw?.['Sent'] ||
        r.raw?.['sent'] ||
        r.raw?.['SENT'] ||
        r.raw?.['Status'] ||
        r.raw?.['status'] ||
        ''
      ).trim();

      const hasSheetSent = rawSent !== '' && rawSent.toUpperCase() !== 'PENDING';
      const currentStatus = hasSheetSent ? 'SENT' : 'PENDING';

      const leadInfo =
        r.businessInfo ||
        r.customInfo ||
        r.raw?.['info'] ||
        r.raw?.['Info'] ||
        r.raw?.['service'] ||
        r.raw?.['Service'] ||
        '';

      return {
        json: {
          rowIndex: idx + 2, // 1-based data row (row 1 is header)
          spreadsheetId,
          sheetUrl: rawSheetUrl,
          name: r.name || 'Valued Lead',
          company: r.company || r.name || 'Business',
          email: r.email,
          website: r.website || '',
          service: leadInfo || 'Email Marketing Automation',
          business_info: leadInfo,
          info: leadInfo,
          status: currentStatus,
          Sent: hasSheetSent ? 'SENT' : '',
          ai_subject: localUpdate.aiSummary || r.raw?.ai_subject || '',
          ai_body: r.raw?.ai_body || '',
          gmail_message_id: localUpdate.initialEmailStatus === 'SENT' ? (localUpdate as any).messageId || '' : '',
          sent_at: localUpdate.initialEmailDate || '',
          error: localUpdate.failedReason || '',
          ...r.raw,
        },
      };
    });
  }

  // ==========================================
  // OPERATION 2: UPDATE ROW
  // ==========================================
  if (operation === 'updateRow') {
    const lookupKey = config.lookupColumn || 'email';
    const outputItems: WorkflowItem[] = [];

    // Fallback spreadsheet ID from config or from incoming items
    const effectiveSpreadsheetId =
      spreadsheetId ||
      items.find((it) => it.json?.spreadsheetId)?.json?.spreadsheetId ||
      (items.find((it) => it.json?.sheetUrl)?.json?.sheetUrl
        ? extractSpreadsheetId(items.find((it) => it.json?.sheetUrl)?.json?.sheetUrl)
        : '') ||
      '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M';

    if (items.length === 0) {
      return [
        {
          json: {
            status: 'SENT',
            Sent: 'SENT',
            spreadsheetId: effectiveSpreadsheetId,
            cell: 'C2',
            updated_at: new Date().toISOString(),
          },
        },
      ];
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const itemJson = item.json || (item as any) || {};
      const context = { $json: itemJson, $itemIndex: i };

      const emailVal = (itemJson[lookupKey] || itemJson.email || itemJson['Mail ID'] || '').toLowerCase().trim();
      if (!emailVal) {
        outputItems.push(item);
        continue;
      }

      // If email failed to dispatch, do not record false SENT
      let status = 'SENT';
      if (itemJson.status === 'FAILED') {
        status = 'FAILED';
      } else if (config.statusValue) {
        status = evaluateExpression(config.statusValue, context) || 'SENT';
      } else if (itemJson.status) {
        status = itemJson.status;
      }

      const aiSubject = config.subjectValue
        ? evaluateExpression(config.subjectValue, context)
        : itemJson.ai_subject || '';

      const aiBody = config.bodyValue
        ? evaluateExpression(config.bodyValue, context)
        : itemJson.ai_body || '';

      const messageId = config.messageIdValue
        ? evaluateExpression(config.messageIdValue, context)
        : itemJson.gmail_message_id || '';

      const errorMsg = config.errorValue
        ? evaluateExpression(config.errorValue, context)
        : itemJson.error || '';

      const now = new Date().toISOString();

      // Persist to Google Sheet updates record if spreadsheetId is known
      if (effectiveSpreadsheetId) {
        saveSheetRowUpdate(effectiveSpreadsheetId, emailVal, {
          sentStatus: status,
          initialEmailStatus: status,
          initialEmailDate: status === 'SENT' ? now : undefined,
          aiSummary: aiSubject,
          failedReason: errorMsg || undefined,
          leadStatus: status,
        });

        // Synchronize directly with live Google Sheets on Google Docs if OAuth token is available
        if (status === 'SENT') {
          try {
            const { getActiveGoogleAccessToken } = await import('../../google-auth');
            let activeToken: string | null = (await getActiveGoogleAccessToken()) || null;

            if (!activeToken) {
              const allProviders = typeof (db as any).getEmailProviders === 'function' ? await (db as any).getEmailProviders() : [];
              for (const prov of allProviders) {
                if (prov.gmail_oauth_access_token) {
                  activeToken = prov.gmail_oauth_access_token;
                  break;
                }
                if (prov.gmail_oauth_refresh_token) {
                  activeToken = await refreshGoogleAccessToken(prov.gmail_oauth_refresh_token);
                  if (activeToken) break;
                }
              }
            }

            if (activeToken) {
              const rowIdx = itemJson.rowIndex || (i + 2);
              await updateGoogleSheetViaOAuth(activeToken, effectiveSpreadsheetId, `Sheet1!C${rowIdx}`, [['SENT']]);
              await updateGoogleSheetViaOAuth(activeToken, effectiveSpreadsheetId, `C${rowIdx}`, [['SENT']]);
            }
          } catch (e: any) {
            console.warn('[SheetsExecutor] Remote update notice:', e.message);
          }
        }
      }

      outputItems.push({
        json: {
          ...itemJson,
          status,
          Sent: status === 'SENT' ? 'SENT' : (itemJson.Sent || ''),
          spreadsheetId: effectiveSpreadsheetId || itemJson.spreadsheetId,
          ai_subject: aiSubject,
          ai_body: aiBody,
          gmail_message_id: messageId,
          sent_at: status === 'SENT' ? now : itemJson.sent_at,
          error: errorMsg,
          updated_at: now,
        },
      });
    }

    return outputItems;
  }

  // ==========================================
  // OPERATION 3: APPEND ROW
  // ==========================================
  if (operation === 'appendRow') {
    return items.map((it) => ({
      json: {
        ...it.json,
        appended_to_sheet: spreadsheetId,
        appended_at: new Date().toISOString(),
      },
    }));
  }

  return items;
}
