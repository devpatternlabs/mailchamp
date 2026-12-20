// Google Sheets Automated Integration & Lead Analysis Service for Bluewave
import fs from 'fs';
import path from 'path';
import { getGoogleOAuthClientId } from './google-auth';

export type LeadStatusType =
  | 'PENDING'
  | 'SENT'
  | 'FAILED'
  | 'SCHEDULED'
  | 'REPLIED'
  | 'INTERESTED'
  | 'NOT INTERESTED'
  | 'MEETING REQUESTED'
  | 'PRICE ENQUIRY'
  | 'FOLLOW-UP LATER'
  | 'UNSUBSCRIBED';

export interface SheetRow {
  rowIndex: number;
  raw: Record<string, string>;
  name: string;
  email: string;
  company: string;
  businessInfo: string;
  website: string;
  customInfo: string;
  // Tracking Columns
  initialEmailStatus: string;
  initialEmailDate: string;
  followUp1Status: string;
  followUp1Date: string;
  followUp2Status: string;
  followUp2Date: string;
  followUp3Status: string;
  followUp3Date: string;
  replyStatus: string;
  leadStatus: LeadStatusType | string;
  aiSummary: string;
  // Legacy fields
  sentStatus: string;
  failedReason: string;
  followUpDate: string;
  repliedStatus: string;
  domain: string;
  isGmail: boolean;
}

export interface SheetRowUpdate {
  initialEmailStatus?: string;
  initialEmailDate?: string;
  followUp1Status?: string;
  followUp1Date?: string;
  followUp2Status?: string;
  followUp2Date?: string;
  followUp3Status?: string;
  followUp3Date?: string;
  replyStatus?: string;
  leadStatus?: LeadStatusType | string;
  aiSummary?: string;
  sentStatus?: string;
  failedReason?: string;
  followUpDate?: string;
  repliedStatus?: string;
}

export interface SheetAnalysis {
  spreadsheetId: string;
  sheetUrl: string;
  totalRows: number;
  validEmailsCount: number;
  invalidEmailsCount: number;
  pendingCount: number;
  sentCount: number;
  failedCount: number;
  repliedCount: number;
  followUpDueCount: number;
  interestedCount: number;
  notInterestedCount: number;
  meetingRequestedCount: number;
  domains: { domain: string; count: number }[];
  deliverabilityScore: number;
  leadProfiles: {
    name: string;
    email: string;
    company: string;
    businessInfo: string;
    profile: string;
    personalizedAngle: string;
    recommendedSubject: string;
  }[];
  executiveSummary: string;
  recommendedAction: string;
}

// In-memory / persistent sheet sync cache per spreadsheet ID
const sheetSyncMemoryCache: Map<string, Record<string, SheetRowUpdate>> = new Map();

const IS_VERCEL_ENV = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const SYNC_STORAGE_DIR = IS_VERCEL_ENV ? path.join('/tmp', '.data') : path.join(process.cwd(), '.data');

function getSyncFilePath(spreadsheetId: string): string {
  try {
    if (!fs.existsSync(SYNC_STORAGE_DIR)) {
      fs.mkdirSync(SYNC_STORAGE_DIR, { recursive: true });
    }
  } catch (_) {}
  return path.join(SYNC_STORAGE_DIR, `sheet_sync_${spreadsheetId}.json`);
}

export function getSheetUpdates(spreadsheetId: string): Record<string, SheetRowUpdate> {
  const mem = sheetSyncMemoryCache.get(spreadsheetId);
  if (mem && Object.keys(mem).length > 0) return mem;

  try {
    const file = getSyncFilePath(spreadsheetId);
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
      if (parsed && typeof parsed === 'object') {
        sheetSyncMemoryCache.set(spreadsheetId, parsed);
        return parsed;
      }
    }
  } catch (_) {}

  return {};
}

export function saveSheetRowUpdate(spreadsheetId: string, email: string, update: SheetRowUpdate) {
  const existing = getSheetUpdates(spreadsheetId);
  const current = existing[email.toLowerCase()] || {};
  existing[email.toLowerCase()] = { ...current, ...update };
  sheetSyncMemoryCache.set(spreadsheetId, existing);

  try {
    const file = getSyncFilePath(spreadsheetId);
    fs.writeFileSync(file, JSON.stringify(existing, null, 2), 'utf-8');
  } catch (_) {}
}

// Explicit manual clear flags to prevent stale CDN cache from resurrecting SENT
const spreadsheetClearedFlags = new Set<string>();

function getClearedFlagFilePath(): string {
  return path.join(SYNC_STORAGE_DIR, 'cleared_sheets.json');
}

export function markSpreadsheetCleared(spreadsheetId: string) {
  if (spreadsheetId) {
    spreadsheetClearedFlags.add(spreadsheetId);
    try {
      if (!fs.existsSync(SYNC_STORAGE_DIR)) fs.mkdirSync(SYNC_STORAGE_DIR, { recursive: true });
      const current = fs.existsSync(getClearedFlagFilePath())
        ? JSON.parse(fs.readFileSync(getClearedFlagFilePath(), 'utf-8'))
        : [];
      if (!current.includes(spreadsheetId)) current.push(spreadsheetId);
      fs.writeFileSync(getClearedFlagFilePath(), JSON.stringify(current), 'utf-8');
    } catch (_) {}
  }
  clearSheetUpdates(spreadsheetId);
}

export function unmarkSpreadsheetCleared(spreadsheetId: string) {
  if (spreadsheetId) {
    spreadsheetClearedFlags.delete(spreadsheetId);
    try {
      if (fs.existsSync(getClearedFlagFilePath())) {
        const current = JSON.parse(fs.readFileSync(getClearedFlagFilePath(), 'utf-8'));
        const filtered = Array.isArray(current) ? current.filter((id: string) => id !== spreadsheetId) : [];
        fs.writeFileSync(getClearedFlagFilePath(), JSON.stringify(filtered), 'utf-8');
      }
    } catch (_) {}
  }
}

export function isSpreadsheetCleared(spreadsheetId?: string): boolean {
  if (!spreadsheetId) return false;
  if (spreadsheetClearedFlags.has(spreadsheetId)) return true;
  try {
    if (fs.existsSync(getClearedFlagFilePath())) {
      const current = JSON.parse(fs.readFileSync(getClearedFlagFilePath(), 'utf-8'));
      if (Array.isArray(current) && current.includes(spreadsheetId)) {
        spreadsheetClearedFlags.add(spreadsheetId);
        return true;
      }
    }
  } catch (_) {}
  return false;
}

export function clearSheetUpdates(spreadsheetId: string) {
  sheetSyncMemoryCache.delete(spreadsheetId);
  try {
    const file = getSyncFilePath(spreadsheetId);
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
    }
  } catch (_) {}
}

/**
 * Extracts Google Spreadsheet ID from URL or bare ID string
 */
export function extractSpreadsheetId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();

  // If already bare ID
  if (/^[a-zA-Z0-9-_]{25,60}$/.test(trimmed)) {
    return trimmed;
  }

  // From /d/<ID>/ URL format
  const match = trimmed.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }

  // From id=<ID> parameter
  const paramMatch = trimmed.match(/[?&]id=([a-zA-Z0-9-_]+)/);
  if (paramMatch && paramMatch[1]) {
    return paramMatch[1];
  }

  return null;
}

/**
 * Robust CSV parser that handles quotes, escaped quotes, and newlines.
 * Gracefully accepts either a raw CSV string or an object containing { csvText }.
 */
export function parseCSV(rawText: string | { csvText?: string } | any): string[][] {
  const text =
    typeof rawText === 'string'
      ? rawText
      : rawText && typeof rawText === 'object' && typeof rawText.csvText === 'string'
      ? rawText.csvText
      : '';
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let insideQuote = false;

  const cleanText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (char === '"') {
      if (insideQuote && nextChar === '"') {
        currentCell += '"';
        i++; // skip escaped quote
      } else {
        insideQuote = !insideQuote;
      }
    } else if (char === ',' && !insideQuote) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\n' && !insideQuote) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((c) => c !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Fetches CSV directly from Google Sheets export URL or OAuth API
 */
export async function fetchGoogleSheetCSV(
  urlOrId: string,
  gid: string = '0',
  explicitAccessToken?: string
): Promise<{
  csvText: string;
  spreadsheetId: string;
  sheetUrl: string;
}> {
  const spreadsheetId = extractSpreadsheetId(urlOrId);
  if (!spreadsheetId) {
    throw new Error('Invalid Google Sheets URL or Spreadsheet ID. Please verify the URL.');
  }

  // Automatically resolve active OAuth access token if not passed explicitly
  const { getActiveGoogleAccessToken } = await import('./google-auth');
  const accessToken = await getActiveGoogleAccessToken(explicitAccessToken);

  // Strategy 1: Google Sheets API v4 (Official authenticated API - works for ALL Google Sheets with one-time permission)
  if (accessToken) {
    try {
      const sheetsUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:ZZ?valueRenderOption=FORMATTED_VALUE`;
      const res = await fetch(sheetsUrl, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json.values && Array.isArray(json.values) && json.values.length > 0) {
          const csvText = json.values
            .map((row: any[]) =>
              row
                .map((cell: any) => {
                  const val = cell === null || cell === undefined ? '' : String(cell);
                  return val.includes(',') || val.includes('"') || val.includes('\n')
                    ? `"${val.replace(/"/g, '""')}"`
                    : val;
                })
                .join(',')
            )
            .join('\n');

          return {
            csvText,
            spreadsheetId,
            sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
          };
        }
      }
    } catch (_) {
      // Fall through to Strategy 2
    }

    // Strategy 2: Google Drive API v3 CSV export
    try {
      const driveExportUrl = `https://www.googleapis.com/drive/v3/files/${spreadsheetId}/export?mimeType=text/csv`;
      const res = await fetch(driveExportUrl, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const csvText = await res.text();
        if (csvText && csvText.trim().length > 0) {
          return {
            csvText,
            spreadsheetId,
            sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
          };
        }
      }
    } catch (_) {
      // Fall through to Strategy 3
    }
  }

  // Strategy 3: Standard Google Sheets CSV export endpoint with Bearer auth header if available
  const exportUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}&_t=${Date.now()}`;
  const exportHeaders: Record<string, string> = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BluewaveAutomation/2.0',
  };
  if (accessToken) {
    exportHeaders['Authorization'] = `Bearer ${accessToken}`;
  }

  const res = await fetch(exportUrl, {
    headers: exportHeaders,
    cache: 'no-store',
  });

  if (res.ok) {
    const csvText = await res.text();
    if (csvText && csvText.trim() !== '') {
      return {
        csvText,
        spreadsheetId,
        sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
      };
    }
  }

  // If authenticated export failed (e.g. expired token), retry publicly without Authorization header
  if (!res.ok && accessToken) {
    try {
      const publicRes = await fetch(exportUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BluewaveAutomation/2.0',
        },
        cache: 'no-store',
      });
      if (publicRes.ok) {
        const publicCsv = await publicRes.text();
        if (publicCsv && publicCsv.trim() !== '') {
          return {
            csvText: publicCsv,
            spreadsheetId,
            sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
          };
        }
      }
    } catch (_) {}
  }

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error(`Google Spreadsheet not found (${spreadsheetId}). Ensure the link is correct.`);
    }
    if (res.status === 401 || res.status === 403) {
      if (!accessToken) {
        throw new Error('Google Spreadsheet requires permission. Connect your Google Account once to authorize all sheets.');
      } else {
        throw new Error('Google Spreadsheet access denied. Make sure your connected Google account has access to this sheet.');
      }
    }
    throw new Error(`Failed to fetch Google Sheet: HTTP ${res.status} ${res.statusText}`);
  }

  const csvText = await res.text();
  if (!csvText || csvText.trim() === '') {
    throw new Error('Google Sheet is empty or could not be read.');
  }

  return {
    csvText,
    spreadsheetId,
    sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`,
  };
}

/**
 * Parses and maps CSV into typed SheetRow array with intelligent column detection.
 * Gracefully accepts either a raw CSV string or an object containing { csvText }.
 */
export function parseSheetRows(
  csvInput: string | { csvText?: string } | any,
  spreadsheetId?: string
): { headers: string[]; rows: SheetRow[] } {
  const csvText =
    typeof csvInput === 'string'
      ? csvInput
      : csvInput && typeof csvInput === 'object' && typeof csvInput.csvText === 'string'
      ? csvInput.csvText
      : '';
  const matrix = parseCSV(csvText);
  if (matrix.length < 1) {
    throw new Error('No data found in the spreadsheet.');
  }

  const headers = matrix[0];
  const headerLowers = headers.map((h) => h.toLowerCase().trim());

  // Detect column indexes with flexible synonyms
  const nameIdx = headerLowers.findIndex((h) =>
    ['name', 'full name', 'first name', 'contact', 'lead name'].includes(h)
  );

  const emailIdx = headerLowers.findIndex((h) =>
    ['mail id', 'email', 'mail', 'email address', 'e-mail', 'mailid'].includes(h)
  );

  if (emailIdx === -1) {
    throw new Error(
      `Could not find an email column in the spreadsheet. Found columns: [${headers.join(
        ', '
      )}]. Please include a "Mail ID" or "Email" column.`
    );
  }

  const companyIdx = headerLowers.findIndex((h) =>
    ['company', 'business', 'organization', 'company name', 'agency'].includes(h)
  );

  const businessInfoIdx = headerLowers.findIndex((h) =>
    [
      'business information',
      'business info',
      'info',
      'description',
      'products',
      'services',
      'industry',
      'about',
    ].includes(h)
  );

  const websiteIdx = headerLowers.findIndex((h) =>
    ['website', 'site', 'url', 'web', 'domain'].includes(h)
  );

  const customInfoIdx = headerLowers.findIndex((h) =>
    ['custom information', 'custom info', 'notes', 'custom', 'comments'].includes(h)
  );

  // Tracking columns
  const initialStatusIdx = headerLowers.findIndex((h) =>
    ['initial email status', 'initial status', 'sent', 'sent status', 'status'].includes(h)
  );
  const initialDateIdx = headerLowers.findIndex((h) =>
    ['initial email date', 'initial date', 'sent date', 'sent_at'].includes(h)
  );

  const f1StatusIdx = headerLowers.findIndex((h) =>
    ['follow-up 1 status', 'follow up 1 status', 'followup 1 status', 'f1 status'].includes(h)
  );
  const f1DateIdx = headerLowers.findIndex((h) =>
    ['follow-up 1 date', 'follow up 1 date', 'followup 1 date', 'f1 date'].includes(h)
  );

  const f2StatusIdx = headerLowers.findIndex((h) =>
    ['follow-up 2 status', 'follow up 2 status', 'followup 2 status', 'f2 status'].includes(h)
  );
  const f2DateIdx = headerLowers.findIndex((h) =>
    ['follow-up 2 date', 'follow up 2 date', 'followup 2 date', 'f2 date'].includes(h)
  );

  const f3StatusIdx = headerLowers.findIndex((h) =>
    ['follow-up 3 status', 'follow up 3 status', 'followup 3 status', 'f3 status'].includes(h)
  );
  const f3DateIdx = headerLowers.findIndex((h) =>
    ['follow-up 3 date', 'follow up 3 date', 'followup 3 date', 'f3 date'].includes(h)
  );

  const replyStatusIdx = headerLowers.findIndex((h) =>
    ['reply status', 'replied', 'reply', 'responded'].includes(h)
  );

  const leadStatusIdx = headerLowers.findIndex((h) =>
    ['lead status', 'prospect status', 'outcome', 'lead classification'].includes(h)
  );

  const aiSummaryIdx = headerLowers.findIndex((h) =>
    ['ai summary', 'ai insights', 'summary', 'classification summary'].includes(h)
  );

  // Cached sync updates from memory
  const cachedUpdates = spreadsheetId ? getSheetUpdates(spreadsheetId) : {};

  const rows: SheetRow[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    const rawMap: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rawMap[h] = row[idx] || '';
    });

    const email = (row[emailIdx] || '').trim();
    if (!email) continue; // skip blank rows

    const name = nameIdx !== -1 ? (row[nameIdx] || '').trim() : email.split('@')[0];
    const company = (companyIdx !== -1 && (row[companyIdx] || '').trim()) ? (row[companyIdx] || '').trim() : name;
    const businessInfo = businessInfoIdx !== -1 ? (row[businessInfoIdx] || '').trim() : '';
    const website = websiteIdx !== -1 ? (row[websiteIdx] || '').trim() : '';
    const customInfo = customInfoIdx !== -1 ? (row[customInfoIdx] || '').trim() : '';

    // Sheet raw values: Col C is the 'Sent' column in Google Sheets
    // "the automotion i want the sent showing lead do not made mails ok if they have empty only it made mail oky"
    // "in sheet i remove sent status but in this it showing sent ststus i made clear in sheet it will also made clear in tool also"
    // The live Google Sheet is the SINGLE SOURCE OF TRUTH: If Column C is blank/empty, it is PENDING!
    const rawSheetCell = initialStatusIdx !== -1 ? (row[initialStatusIdx] || '').trim() : '';
    const wasExplicitlyCleared = isSpreadsheetCleared(spreadsheetId);
    const hasRawSheetSent = !wasExplicitlyCleared && rawSheetCell !== '' && rawSheetCell.toUpperCase() !== 'PENDING';
    const update = cachedUpdates[email.toLowerCase()];

    // Only consider SENT if the actual Google Sheet has SENT, or if an OAuth update succeeded in current execution
    const isSent = hasRawSheetSent;

    // If Google Sheet has Column C empty, purge any old cached SENT state so lead can be sent
    if (!hasRawSheetSent && update) {
      if (update.sentStatus === 'SENT' || update.initialEmailStatus === 'SENT') {
        update.sentStatus = '';
        update.initialEmailStatus = 'PENDING';
        update.leadStatus = 'PENDING';
      }
    }

    let initialEmailStatus = isSent ? 'SENT' : (update?.initialEmailStatus || 'PENDING');
    let sentStatus = isSent ? 'SENT' : '';
    let initialEmailDate = isSent ? (update?.initialEmailDate || (initialDateIdx !== -1 ? (row[initialDateIdx] || '').trim() : '')) : '';
    let followUp1Status = update?.followUp1Status || (f1StatusIdx !== -1 ? (row[f1StatusIdx] || '').trim() : '');
    let followUp1Date = update?.followUp1Date || (f1DateIdx !== -1 ? (row[f1DateIdx] || '').trim() : '');
    let followUp2Status = update?.followUp2Status || (f2StatusIdx !== -1 ? (row[f2StatusIdx] || '').trim() : '');
    let followUp2Date = update?.followUp2Date || (f2DateIdx !== -1 ? (row[f2DateIdx] || '').trim() : '');
    let followUp3Status = update?.followUp3Status || (f3StatusIdx !== -1 ? (row[f3StatusIdx] || '').trim() : '');
    let followUp3Date = update?.followUp3Date || (f3DateIdx !== -1 ? (row[f3DateIdx] || '').trim() : '');
    let replyStatus = update?.replyStatus || (replyStatusIdx !== -1 ? (row[replyStatusIdx] || '').trim() : '');
    let leadStatus = isSent ? 'SENT' : (update?.leadStatus || (leadStatusIdx !== -1 ? (row[leadStatusIdx] || '').trim() : 'PENDING'));
    let aiSummary = update?.aiSummary || (aiSummaryIdx !== -1 ? (row[aiSummaryIdx] || '').trim() : '');

    rawMap['Sent'] = isSent ? 'SENT' : '';
    rawMap['sent'] = isSent ? 'SENT' : '';
    rawMap['Status'] = isSent ? 'SENT' : 'PENDING';
    if (initialStatusIdx !== -1 && headers[initialStatusIdx]) {
      rawMap[headers[initialStatusIdx]] = isSent ? 'SENT' : '';
    }

    const domain = email.split('@')[1]?.toLowerCase() || '';
    const isGmail = domain === 'gmail.com' || domain === 'googlemail.com';

    rows.push({
      rowIndex: r + 1, // 1-based spreadsheet row number (row 1 is header, row 2 is first lead)
      raw: rawMap,
      name,
      email,
      company,
      businessInfo,
      website,
      customInfo,
      initialEmailStatus: initialEmailStatus || (row[initialStatusIdx] ? 'SENT' : 'PENDING'),
      initialEmailDate,
      followUp1Status,
      followUp1Date,
      followUp2Status,
      followUp2Date,
      followUp3Status,
      followUp3Date,
      replyStatus: replyStatus || 'PENDING',
      leadStatus: leadStatus || 'PENDING',
      aiSummary,
      sentStatus: initialEmailStatus || (row[initialStatusIdx] ? 'SENT' : ''),
      failedReason: initialEmailStatus === 'FAILED' ? 'Delivery rejected' : '',
      followUpDate: followUp1Date || '',
      repliedStatus: replyStatus,
      domain,
      isGmail,
    });
  }

  return { headers, rows };
}

/**
 * Intelligent Lead & Content Analysis of Google Sheet Contacts
 */
export function analyzeSheetData(spreadsheetId: string, sheetUrl: string, rows: SheetRow[]): SheetAnalysis {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  let validEmailsCount = 0;
  let invalidEmailsCount = 0;
  let pendingCount = 0;
  let sentCount = 0;
  let failedCount = 0;
  let repliedCount = 0;
  let followUpDueCount = 0;
  let interestedCount = 0;
  let notInterestedCount = 0;
  let meetingRequestedCount = 0;

  const domainCounts: Record<string, number> = {};

  rows.forEach((r) => {
    if (emailRegex.test(r.email)) {
      validEmailsCount++;
    } else {
      invalidEmailsCount++;
    }

    if (r.domain) {
      domainCounts[r.domain] = (domainCounts[r.domain] || 0) + 1;
    }

    const s = (r.initialEmailStatus || r.sentStatus || '').toUpperCase();
    if (s.includes('SENT')) {
      sentCount++;
    } else if (s.includes('FAILED')) {
      failedCount++;
    } else {
      pendingCount++;
    }

    const rep = (r.replyStatus || r.repliedStatus || '').toUpperCase();
    if (rep.includes('REPLI') || rep.includes('YES')) {
      repliedCount++;
    }

    const ls = (r.leadStatus || '').toUpperCase();
    if (ls.includes('INTERESTED') && !ls.includes('NOT')) {
      interestedCount++;
    } else if (ls.includes('NOT INTERESTED')) {
      notInterestedCount++;
    } else if (ls.includes('MEETING')) {
      meetingRequestedCount++;
    }

    if (r.followUp1Status === 'SCHEDULED' || r.followUp2Status === 'SCHEDULED') {
      followUpDueCount++;
    }
  });

  const domains = Object.entries(domainCounts)
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count);

  const leadProfiles = rows.slice(0, 15).map((r) => {
    const nameLower = (r.name + ' ' + r.company + ' ' + r.businessInfo).toLowerCase();
    let profile = 'B2B Commercial Prospect';
    let personalizedAngle = 'Introduce automated pipeline acceleration and deliverability.';

    if (nameLower.includes('pattern') || nameLower.includes('dev') || nameLower.includes('tech') || nameLower.includes('labs')) {
      profile = 'Software Engineering & Digital Product Studio';
      personalizedAngle = 'Highlight developer-friendly automations, high API throughput, and modern deliverability.';
    } else if (nameLower.includes('namma') || nameLower.includes('web') || nameLower.includes('agency')) {
      profile = 'Web Design & Digital Growth Agency';
      personalizedAngle = 'Emphasize client onboarding, drag-and-drop email builder, and 30% OFF promotion.';
    }

    return {
      name: r.name,
      email: r.email,
      company: r.company || r.name,
      businessInfo: r.businessInfo || profile,
      profile,
      personalizedAngle,
      recommendedSubject: `Exclusive 30% Off Bluewave for ${r.name} | Smart Marketing Automation`,
    };
  });

  const deliverabilityScore = rows.length > 0 ? Math.round((validEmailsCount / rows.length) * 100) : 100;

  const executiveSummary = `${rows.length} contacts analyzed from connected Google Sheet. ${validEmailsCount} active leads ready for automated outreach (${deliverabilityScore}% deliverability score). ${pendingCount} pending initial email, ${sentCount} sent, ${repliedCount} replied, ${interestedCount} interested.`;

  const recommendedAction = pendingCount > 0
    ? `Dispatch automated personalized email to ${pendingCount} pending lead(s) with automated 3-day and 8-day follow-up sequences.`
    : `All leads contacted. Automatic follow-up engine will monitor replies and schedule stage follow-ups.`;

  return {
    spreadsheetId,
    sheetUrl,
    totalRows: rows.length,
    validEmailsCount,
    invalidEmailsCount,
    pendingCount,
    sentCount,
    failedCount,
    repliedCount,
    followUpDueCount,
    interestedCount,
    notInterestedCount,
    meetingRequestedCount,
    domains,
    deliverabilityScore,
    leadProfiles,
    executiveSummary,
    recommendedAction,
  };
}

/**
 * Re-constructs updated CSV to export or paste back into Google Sheets with full tracking columns
 */
export function generateUpdatedCSV(
  originalHeaders: string[],
  rows: SheetRow[],
  updates: Record<string, SheetRowUpdate>
): string {
  // Ensure required tracking headers exist
  const headers = [...originalHeaders];
  const headerLowers = headers.map((h) => h.toLowerCase());

  const ensureHeader = (title: string, synonyms: string[]) => {
    if (!headerLowers.some((h) => synonyms.includes(h))) {
      headers.push(title);
      headerLowers.push(title.toLowerCase());
    }
  };

  ensureHeader('Initial Email Status', ['initial email status', 'initial status', 'sent', 'status']);
  ensureHeader('Initial Email Date', ['initial email date', 'initial date', 'sent date']);
  ensureHeader('Follow-up 1 Status', ['follow-up 1 status', 'follow up 1 status', 'f1 status']);
  ensureHeader('Follow-up 1 Date', ['follow-up 1 date', 'follow up 1 date', 'f1 date']);
  ensureHeader('Follow-up 2 Status', ['follow-up 2 status', 'follow up 2 status', 'f2 status']);
  ensureHeader('Follow-up 2 Date', ['follow-up 2 date', 'follow up 2 date', 'f2 date']);
  ensureHeader('Follow-up 3 Status', ['follow-up 3 status', 'follow up 3 status', 'f3 status']);
  ensureHeader('Follow-up 3 Date', ['follow-up 3 date', 'follow up 3 date', 'f3 date']);
  ensureHeader('Reply Status', ['reply status', 'replied', 'reply']);
  ensureHeader('Lead Status', ['lead status', 'prospect status', 'outcome']);
  ensureHeader('AI Summary', ['ai summary', 'ai insights', 'summary']);

  const escapeCell = (val: string) => {
    if (!val) return '';
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const lines = [headers.map(escapeCell).join(',')];

  rows.forEach((row) => {
    const update = updates[row.email.toLowerCase()] || {};
    const lineCells = headers.map((header) => {
      const hLower = header.toLowerCase();

      if (['initial email status', 'initial status', 'sent', 'sent status', 'status'].includes(hLower)) {
        return escapeCell(update.initialEmailStatus || update.sentStatus || row.initialEmailStatus || row.sentStatus || '');
      }
      if (['initial email date', 'initial date', 'sent date'].includes(hLower)) {
        return escapeCell(update.initialEmailDate || row.initialEmailDate || '');
      }
      if (['follow-up 1 status', 'follow up 1 status', 'f1 status'].includes(hLower)) {
        return escapeCell(update.followUp1Status || row.followUp1Status || '');
      }
      if (['follow-up 1 date', 'follow up 1 date', 'f1 date'].includes(hLower)) {
        return escapeCell(update.followUp1Date || row.followUp1Date || '');
      }
      if (['follow-up 2 status', 'follow up 2 status', 'f2 status'].includes(hLower)) {
        return escapeCell(update.followUp2Status || row.followUp2Status || '');
      }
      if (['follow-up 2 date', 'follow up 2 date', 'f2 date'].includes(hLower)) {
        return escapeCell(update.followUp2Date || row.followUp2Date || '');
      }
      if (['follow-up 3 status', 'follow up 3 status', 'f3 status'].includes(hLower)) {
        return escapeCell(update.followUp3Status || row.followUp3Status || '');
      }
      if (['follow-up 3 date', 'follow up 3 date', 'f3 date'].includes(hLower)) {
        return escapeCell(update.followUp3Date || row.followUp3Date || '');
      }
      if (['reply status', 'replied', 'reply'].includes(hLower)) {
        return escapeCell(update.replyStatus || update.repliedStatus || row.replyStatus || row.repliedStatus || '');
      }
      if (['lead status', 'prospect status', 'outcome'].includes(hLower)) {
        return escapeCell(update.leadStatus || row.leadStatus || '');
      }
      if (['ai summary', 'ai insights', 'summary'].includes(hLower)) {
        return escapeCell(update.aiSummary || row.aiSummary || '');
      }

      // Preserve any unrelated original columns
      return escapeCell(row.raw[header] || '');
    });
    lines.push(lineCells.join(','));
  });

  return lines.join('\r\n');
}

/**
 * Given headers and target column name (e.g. 'Sent'), resolves the 1-based column letter (A, B, C, etc.)
 */
export function getColumnLetterForHeader(headers: string[], targetHeader: string, fallbackLetter: string = 'C'): string {
  if (!headers || headers.length === 0) return fallbackLetter;
  const targetLower = targetHeader.trim().toLowerCase();
  const idx = headers.findIndex((h) => h.trim().toLowerCase() === targetLower);
  if (idx === -1) return fallbackLetter;

  let letter = '';
  let col = idx;
  while (col >= 0) {
    letter = String.fromCharCode((col % 26) + 65) + letter;
    col = Math.floor(col / 26) - 1;
  }
  return letter || fallbackLetter;
}

/**
 * Direct Google Sheets API update using OAuth Access Token
 * Automatically uses the active authorized token so one-time permission applies to all sheets
 */
export async function updateGoogleSheetViaOAuth(
  accessToken: string,
  spreadsheetId: string,
  range: string,
  values: string[][]
): Promise<{ success: boolean; updatedCells?: number; error?: string }> {
  try {
    let token = accessToken;
    if (!token || !token.trim()) {
      const { getActiveGoogleAccessToken } = await import('./google-auth');
      const resolved = await getActiveGoogleAccessToken();
      if (resolved) token = resolved;
    }

    if (!token) {
      return { success: false, error: 'No active Google OAuth token found. Please connect your Google account once.' };
    }

    // Determine cell coordinate, e.g. "C2" from "Sheet1!C2"
    let cellCoord = range;
    if (range.includes('!')) {
      cellCoord = range.split('!')[1];
    }

    // Attempt to discover the real first sheet title
    let discoveredTitle: string | null = null;
    try {
      const metaRes = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (metaRes.ok) {
        const metaJson = await metaRes.json();
        discoveredTitle = metaJson.sheets?.[0]?.properties?.title || null;
      }
    } catch (_) {}

    const candidateRanges: string[] = [];
    if (discoveredTitle) {
      candidateRanges.push(`'${discoveredTitle}'!${cellCoord}`);
    }
    candidateRanges.push(range);
    candidateRanges.push(`Sheet1!${cellCoord}`);
    candidateRanges.push(cellCoord);

    for (const testRange of candidateRanges) {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(
        testRange
      )}?valueInputOption=USER_ENTERED`;

      let res = await fetch(url, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values }),
      });

      if (!res.ok && (res.status === 401 || res.status === 403)) {
        try {
          const { refreshGoogleAccessToken, getPersistedGoogleTokens } = await import('./google-auth');
          const persisted = getPersistedGoogleTokens();
          if (persisted?.refresh_token) {
            const fresh = await refreshGoogleAccessToken(persisted.refresh_token);
            if (fresh) {
              token = fresh;
              res = await fetch(url, {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${fresh}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ values }),
              });
            }
          }
        } catch (_) {}
      }

      if (res.ok) {
        const data = await res.json();
        return { success: true, updatedCells: data.updatedCells || 1 };
      }
    }

    return { success: false, error: 'Could not update Google Sheets range with provided token' };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}
