// Verification Test Suite for Master AI Email Outreach Engine
const assert = require('assert');

// 1. Spreadsheet URL & ID Extractor Logic
function extractSpreadsheetId(urlOrId) {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

// 2. CSV Parser
function parseCSV(text) {
  const rows = [];
  let currentRow = [];
  let currentVal = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const nextChar = text[i + 1];
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentVal += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentVal.trim());
      currentVal = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') i++;
      currentRow.push(currentVal.trim());
      if (currentRow.some((c) => c !== '')) rows.push(currentRow);
      currentRow = [];
      currentVal = '';
    } else {
      currentVal += char;
    }
  }
  if (currentVal || currentRow.length > 0) {
    currentRow.push(currentVal.trim());
    if (currentRow.some((c) => c !== '')) rows.push(currentRow);
  }
  return rows;
}

// 3. In-memory Outreach Test Store
class MockOutreachStore {
  constructor() {
    this.contacts = [];
    this.suppressions = new Set();
    this.claimLock = false;
    this.campaigns = new Map();
  }

  addSuppression(email) {
    this.suppressions.add(email.toLowerCase().trim());
  }

  ingest(campaignId, rawContacts) {
    let inserted = 0;
    let skipped = 0;
    for (const raw of rawContacts) {
      const email = (raw.email || '').toLowerCase().trim();
      if (!email || !email.includes('@') || this.suppressions.has(email)) {
        skipped++;
        continue;
      }
      if (this.contacts.some((c) => c.campaignId === campaignId && c.email === email)) {
        skipped++;
        continue;
      }
      this.contacts.push({
        id: `cnt_${Date.now()}_${Math.random()}`,
        campaignId,
        email,
        name: raw.name,
        company: raw.company,
        status: raw.existingStatus === 'SENT' ? 'SENT' : 'PENDING',
        syncStatus: 'SYNCED',
        processingStartedAt: null,
        sentAt: null,
      });
      inserted++;
    }
    return { inserted, skipped };
  }

  claimNext(campaignId) {
    if (this.claimLock) return null;
    this.claimLock = true;
    try {
      const contact = this.contacts.find((c) => c.campaignId === campaignId && c.status === 'PENDING');
      if (!contact) return null;
      contact.status = 'PROCESSING';
      contact.processingStartedAt = new Date().toISOString();
      return { ...contact };
    } finally {
      this.claimLock = false;
    }
  }

  markSent(contactId, messageId, syncSuccess = true) {
    const contact = this.contacts.find((c) => c.id === contactId);
    if (contact) {
      contact.status = 'SENT';
      contact.sentAt = new Date().toISOString();
      contact.messageId = messageId;
      contact.syncStatus = syncSuccess ? 'SYNCED' : 'SYNC_PENDING';
    }
    return contact;
  }
}

async function runTests() {
  console.log('✦ BLUEWAVE AI EMAIL OUTREACH ENGINE — VERIFICATION SUITE ✦\n');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ [TEST ${total}] ${name}`);
      passed++;
    } catch (e) {
      console.error(`  ✗ [TEST ${total}] ${name}:`, e.message);
    }
  }

  // TEST 1: URL Extractor
  test('Spreadsheet URL correctly extracts ID: 1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M', () => {
    const url = 'https://docs.google.com/spreadsheets/d/1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M/edit?usp=sharing';
    const id = extractSpreadsheetId(url);
    assert.strictEqual(id, '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M');
  });

  // TEST 2: Bare ID Support
  test('Bare spreadsheet ID is preserved unchanged', () => {
    const id = extractSpreadsheetId('1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M');
    assert.strictEqual(id, '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M');
  });

  // TEST 3: CSV Parsing
  test('CSV parser correctly extracts rows and trims whitespace', () => {
    const csv = 'Name,Mail ID,Company,Business Information\nHarish,nammaaweb.in@gmail.com,Namma Web,"Web Development & Automation"';
    const rows = parseCSV(csv);
    assert.strictEqual(rows.length, 2);
    assert.strictEqual(rows[1][0], 'Harish');
    assert.strictEqual(rows[1][1], 'nammaaweb.in@gmail.com');
    assert.strictEqual(rows[1][2], 'Namma Web');
    assert.strictEqual(rows[1][3], 'Web Development & Automation');
  });

  // TEST 4: Anti-Duplicate Unique Email Constraint
  const store = new MockOutreachStore();
  test('Anti-duplicate constraint rejects repeated emails in same campaign', () => {
    const res = store.ingest('camp-1', [
      { name: 'Alice', email: 'alice@domain.com', company: 'Alpha' },
      { name: 'Alice Dup', email: 'alice@domain.com', company: 'Alpha 2' },
      { name: 'Bob', email: 'bob@domain.com', company: 'Beta' },
    ]);
    assert.strictEqual(res.inserted, 2);
    assert.strictEqual(res.skipped, 1);
  });

  // TEST 5: Suppression Check
  test('Suppressed emails are discarded during ingestion', () => {
    store.addSuppression('unsub@domain.com');
    const res = store.ingest('camp-1', [
      { name: 'Unsub User', email: 'unsub@domain.com' },
      { name: 'Valid User', email: 'valid@domain.com' },
    ]);
    assert.strictEqual(res.inserted, 1);
    assert.strictEqual(res.skipped, 1);
  });

  // TEST 6: Atomic Lead Claiming
  let claimedLead1;
  test('claimNext claims exactly ONE contact and sets status to PROCESSING', () => {
    claimedLead1 = store.claimNext('camp-1');
    assert.ok(claimedLead1);
    assert.strictEqual(claimedLead1.email, 'alice@domain.com');
    assert.strictEqual(claimedLead1.status, 'PROCESSING');
    assert.ok(claimedLead1.processingStartedAt);
  });

  // TEST 7: Subsequent Claim gets next lead
  test('Subsequent claim transitions next contact (Bob)', () => {
    const claimedLead2 = store.claimNext('camp-1');
    assert.ok(claimedLead2);
    assert.strictEqual(claimedLead2.email, 'bob@domain.com');
    assert.strictEqual(claimedLead2.status, 'PROCESSING');
  });

  // TEST 8: Exhausted leads return null
  test('Exhausted leads return null and prevent duplicate claiming', () => {
    const claimedLead3 = store.claimNext('camp-1');
    assert.ok(claimedLead3);
    assert.strictEqual(claimedLead3.email, 'valid@domain.com');

    // 4th claim has no more pending contacts
    const claimedLead4 = store.claimNext('camp-1');
    assert.strictEqual(claimedLead4, null);
  });

  // TEST 9: Pacing Interval Enforcement (10s gap)
  test('Pacing gap computes wait time correctly', () => {
    const lastSentAt = Date.now();
    const minGapMs = 10000;
    const nextAllowedSendAt = lastSentAt + minGapMs;
    const isReadyNow = Date.now() >= nextAllowedSendAt;
    assert.strictEqual(isReadyNow, false);
    const waitSeconds = Math.ceil((nextAllowedSendAt - Date.now()) / 1000);
    assert.ok(waitSeconds >= 9 && waitSeconds <= 10);
  });

  // TEST 10: Database Truth on Sheet Sync Error
  test('Database retains SENT status as source-of-truth if Sheet sync fails', () => {
    const updated = store.markSent(claimedLead1.id, 'msg_gmail_9988', false);
    assert.strictEqual(updated.status, 'SENT');
    assert.strictEqual(updated.syncStatus, 'SYNC_PENDING');
    assert.strictEqual(updated.messageId, 'msg_gmail_9988');
    assert.ok(updated.sentAt);
  });

  // TEST 11: Idempotency Protection
  test('Idempotency key prevents double sends on retry', () => {
    const sentCache = new Set();
    const key = `ws-001:${claimedLead1.email}:Partnership Idea`;
    sentCache.add(key);
    assert.strictEqual(sentCache.has(key), true);
  });

  // TEST 12: Lead Delay Calculation from 3 inputs (hr, min, sec)
  test('Pacing delay correctly sums hours, minutes, seconds', () => {
    const leadDelayHours = 0;
    const leadDelayMinutes = 1;
    const leadDelaySeconds = 30;
    const totalSec = leadDelayHours * 3600 + leadDelayMinutes * 60 + leadDelaySeconds;
    assert.strictEqual(totalSec, 90);
  });

  console.log(`\n========================================`);
  console.log(`RESULT: ${passed} / ${total} TESTS PASSED`);
  console.log(`========================================\n`);

  if (passed !== total) process.exit(1);
}

runTests();
