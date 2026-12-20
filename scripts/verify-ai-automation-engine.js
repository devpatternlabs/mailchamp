// Acceptance Verification Suite for Real-time AI Automation Platform
const assert = require('assert');

async function runSuite() {
  console.log('====================================================');
  console.log('🤖 REAL-TIME AI AUTOMATION WORKFLOW ACCEPTANCE SUITE');
  console.log('====================================================\n');

  // 1. Test Gemini AI Engine
  console.log('▶ [1/6] Verifying Gemini AI Lead Analysis & Email Generation...');
  const { generatePersonalizedEmail, generateFollowUpEmail, classifyIncomingReply } = require('../lib/gemini');

  const testLead = {
    name: 'Harish R',
    email: 'devpatternlabs@gmail.com',
    company: 'Pattern Labs',
    businessInfo: 'AI-driven full-stack web and SaaS digital product agency',
    website: 'https://patternlabs.dev',
  };

  const emailResult = await generatePersonalizedEmail(testLead, {
    senderCompany: 'Bluewave',
    valueProposition: '30% revenue growth with autonomous email marketing',
  });

  assert(emailResult.subject && emailResult.subject.length > 5, 'Subject line should be generated');
  assert(emailResult.bodyText && emailResult.bodyText.length > 20, 'Body text should be generated');
  assert(emailResult.bodyHtml && emailResult.bodyHtml.includes('<p>'), 'HTML body should be generated');
  console.log('  ✔ Gemini Subject:', emailResult.subject);
  console.log('  ✔ Gemini Reasoning:', emailResult.reasoning);

  // 2. Test Follow-up Sequences
  console.log('\n▶ [2/6] Verifying Follow-up Sequence Generation (Stages 1, 2, 3)...');
  const f1 = await generateFollowUpEmail(1, testLead, emailResult.subject);
  const f2 = await generateFollowUpEmail(2, testLead, emailResult.subject);
  const f3 = await generateFollowUpEmail(3, testLead, emailResult.subject);

  assert(f1.subject.startsWith('Re:'), 'Follow-up 1 subject should start with Re:');
  assert(f2.subject.startsWith('Re:'), 'Follow-up 2 subject should start with Re:');
  assert(f3.subject.startsWith('Re:'), 'Follow-up 3 subject should start with Re:');
  console.log('  ✔ Follow-up 1 (+3d):', f1.subject);
  console.log('  ✔ Follow-up 2 (+8d):', f2.subject);
  console.log('  ✔ Follow-up 3 (+15d):', f3.subject);

  // 3. Test Incoming Email Reply Classification
  console.log('\n▶ [3/6] Verifying Customer Reply Classification with Gemini AI...');
  
  // Test INTERESTED
  const cInterested = await classifyIncomingReply(
    "Hi, we would love to see how Bluewave works for our team. Can you send over a demo?",
    emailResult.subject
  );
  assert.strictEqual(cInterested.classification, 'INTERESTED');
  console.log('  ✔ Classified "love to see how it works" as:', cInterested.classification);

  // Test MEETING REQUESTED
  const cMeeting = await classifyIncomingReply(
    "Sounds great. Are you free for a 15-minute Google Meet call on Thursday at 3 PM?",
    emailResult.subject
  );
  assert.strictEqual(cMeeting.classification, 'MEETING REQUESTED');
  console.log('  ✔ Classified "free for Google Meet call" as:', cMeeting.classification);

  // Test NOT INTERESTED
  const cNotInterested = await classifyIncomingReply(
    "Thanks for reaching out, but we are not interested at this moment. Please don't email us.",
    emailResult.subject
  );
  assert(['NOT INTERESTED', 'UNSUBSCRIBE'].includes(cNotInterested.classification));
  console.log('  ✔ Classified "not interested" as:', cNotInterested.classification);

  // Test OUT OF OFFICE
  const cOoo = await classifyIncomingReply(
    "Thank you for your message. I am currently out of the office on annual leave until next Monday.",
    emailResult.subject
  );
  assert.strictEqual(cOoo.classification, 'OUT OF OFFICE');
  assert.strictEqual(cOoo.isOutOfOffice, true);
  console.log('  ✔ Classified away message as:', cOoo.classification, '(isOutOfOffice = true)');

  // 4. Test Google Sheets Real-time Synchronization
  console.log('\n▶ [4/6] Verifying Real-Time Google Sheets Synchronization & CSV Export...');
  const {
    fetchGoogleSheetCSV,
    parseSheetRows,
    saveSheetRowUpdate,
    generateUpdatedCSV,
    getSheetUpdates,
  } = require('../lib/google-sheets');

  const sheetUrl = 'https://docs.google.com/spreadsheets/d/1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M/edit?usp=sharing';
  const { csvText, spreadsheetId } = await fetchGoogleSheetCSV(sheetUrl);
  const { headers, rows } = parseSheetRows(csvText, spreadsheetId);

  assert(rows.length >= 2, 'Should read at least 2 rows from the user sheet');
  console.log(`  ✔ Successfully parsed ${rows.length} rows from Google Sheet ${spreadsheetId}`);

  // Test saving row updates
  saveSheetRowUpdate(spreadsheetId, 'devpatternlabs@gmail.com', {
    initialEmailStatus: 'SENT',
    initialEmailDate: new Date().toISOString(),
    followUp1Status: 'SCHEDULED',
    followUp1Date: '+3 Days IST',
    replyStatus: 'REPLIED',
    leadStatus: 'INTERESTED',
    aiSummary: 'Prospect interested in 30% OFF promotion & demo call',
  });

  const updates = getSheetUpdates(spreadsheetId);
  const updatedCSV = generateUpdatedCSV(headers, rows, updates);
  assert(updatedCSV.includes('SENT'), 'Exported CSV should include SENT');
  assert(updatedCSV.includes('INTERESTED'), 'Exported CSV should include INTERESTED');
  console.log('  ✔ Verified Google Sheets synchronization and CSV export');

  // 5. Test Inbox Monitor & Follow-up Auto-cancellation
  console.log('\n▶ [5/6] Verifying Inbox Monitor & Auto-Cancellation of Follow-ups...');
  const { processIncomingReply } = require('../lib/inbox-monitor');

  const replyResult = await processIncomingReply(
    {
      fromEmail: 'devpatternlabs@gmail.com',
      fromName: 'Harish R',
      subject: 'Re: Exclusive 30% Off Bluewave',
      bodyText: 'We loved the proposal! When can we schedule a demo call?',
      spreadsheetId,
    },
    'ws-bluewave-default-001'
  );

  assert.strictEqual(replyResult.followUpsCancelled, true, 'Follow-ups must be cancelled on real reply');
  assert(replyResult.classification === 'INTERESTED' || replyResult.classification === 'MEETING REQUESTED');
  console.log('  ✔ Reply monitored:', replyResult.leadEmail, '->', replyResult.classification);
  console.log('  ✔ Follow-ups automatically cancelled:', replyResult.followUpsCancelled);

  // 6. Test Workflow Execution Engine
  console.log('\n▶ [6/6] Verifying Workflow Execution Engine in Test Mode...');
  const { executeWorkflow, getExecutionLogs } = require('../lib/workflow-engine');

  const execution = await executeWorkflow('flow-ai-sheets-outreach', 'ws-bluewave-default-001', {
    isTestRun: true,
    allowRealSend: false,
    trigger: 'manual_test',
  });

  assert(execution.id.startsWith('exec-'), 'Execution should have an ID');
  assert.strictEqual(execution.status, 'success', 'Test execution should succeed');
  assert(Object.keys(execution.nodeResults).length >= 4, 'Should execute all 4 primary nodes');
  console.log('  ✔ Workflow execution finished with status:', execution.status);
  console.log('  ✔ Nodes executed:', Object.keys(execution.nodeResults));
  console.log('  ✔ Total leads processed:', execution.stats.totalLeads);
  console.log('  ✔ Follow-ups scheduled:', execution.stats.followUpsScheduled);

  console.log('\n====================================================');
  console.log('🎉 ALL ACCEPTANCE TESTS PASSED SUCCESSFULLY! (6/6)');
  console.log('====================================================\n');
}

runSuite().catch((err) => {
  console.error('\n❌ ACCEPTANCE SUITE FAILED:', err);
  process.exit(1);
});
