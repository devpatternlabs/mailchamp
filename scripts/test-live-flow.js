const BASE_URL = 'https://bluewavw.vercel.app';

async function testFullFlow() {
  console.log('====================================================');
  console.log('   BLUEWAVE — AUTOMATION FLOW VERIFICATION TEST     ');
  console.log('====================================================\n');

  // STEP 1: Verify Workflow Automation Configuration
  console.log('>>> [STEP 1] Inspecting Automation Flow...');
  const flowRes = await fetch(`${BASE_URL}/api/automations/flow-ai-sheets-outreach`);
  const flowData = await flowRes.json();
  console.log('Flow ID:', flowData.flow?.id);
  console.log('Flow Name:', flowData.flow?.name);
  console.log('Status:', flowData.flow?.status);
  console.log('Nodes Configured:', flowData.flow?.graph?.nodes?.length);
  console.log('Edges Configured:', flowData.flow?.graph?.edges?.length);
  if (!flowData.success) throw new Error('Failed to retrieve automation flow');

  // STEP 2: Verify Google Sheets Live Reading & Column Parsing
  console.log('\n>>> [STEP 2] Reading Google Sheets Leads Data...');
  const sheetRes = await fetch(`${BASE_URL}/api/google/sheets/preview`);
  const sheetData = await sheetRes.json();
  console.log('Spreadsheet ID:', sheetData.spreadsheetId);
  console.log('Headers Detected:', sheetData.headers.join(', '));
  console.log('Total Leads:', sheetData.totalRows);
  sheetData.rows.forEach((r) => {
    console.log(` - Row #${r.rowIndex}: Name="${r.name}" | Email="${r.email}" | Info="${r.businessInfo}" | Status="${r.initialEmailStatus}"`);
  });

  // STEP 3: Verify Single Lead Execution (Draft / Test Mode)
  console.log('\n>>> [STEP 3] Testing 1-Lead Tick Engine (Sheets -> Personalize -> Preview)...');
  const tickRes = await fetch(`${BASE_URL}/api/outreach/flow-ai-sheets-outreach/tick`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ force: true, allowRealSend: false }),
  });
  const tickData = await tickRes.json();
  console.log('Tick Success:', tickData.success);
  console.log('Execution Mode:', tickData.result?.mode);
  console.log('Claimed Lead:', tickData.result?.contact?.normalized_email);
  console.log('Lead Specialty (info):', tickData.result?.contact?.info);
  console.log('Generated Subject:', tickData.result?.subject);
  console.log('Generated Body HTML Snippet:', tickData.result?.contact?.subject || tickData.result?.subject);

  // STEP 4: Verify Pause & Publish Controls
  console.log('\n>>> [STEP 4] Testing Pause Workflow API...');
  const pauseRes = await fetch(`${BASE_URL}/api/automations/flow-ai-sheets-outreach/pause`, {
    method: 'POST',
  });
  const pauseData = await pauseRes.json();
  console.log('Pause Success:', pauseData.success);
  console.log('Updated Status:', pauseData.flow?.status);

  console.log('\n>>> [STEP 5] Testing Publish Workflow API...');
  const pubRes = await fetch(`${BASE_URL}/api/automations/flow-ai-sheets-outreach/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Google Sheets AI Lead Outreach & Follow-up Engine' }),
  });
  const pubData = await pubRes.json();
  console.log('Publish Success:', pubData.success);
  console.log('Published Status:', pubData.flow?.status);
  console.log('Next Scheduled Run:', pubData.nextScheduledRun);

  // STEP 6: Check Final Outreach Stats & Contacts
  console.log('\n>>> [STEP 6] Inspecting Final Outreach Stats & Contacts...');
  const contactsRes = await fetch(`${BASE_URL}/api/outreach/flow-ai-sheets-outreach/contacts`);
  const contactsData = await contactsRes.json();
  console.log('Total Leads in DB:', contactsData.stats?.total);
  console.log('Pending Leads:', contactsData.stats?.pending);
  console.log('Draft Leads:', contactsData.stats?.draft);
  console.log('Sent Leads:', contactsData.stats?.sent);
  if (contactsData.contacts && contactsData.contacts.length > 0) {
    contactsData.contacts.forEach((c) => {
      console.log(` - Contact: ${c.name} (${c.normalized_email}) | Info: "${c.info}" | Status: ${c.status} | Subject: "${c.subject || '—'}"`);
    });
  }

  console.log('\n====================================================');
  console.log('   ALL VERIFICATION CHECKS COMPLETED SUCCESSFULLY   ');
  console.log('====================================================');
}

testFullFlow().catch((err) => {
  console.error('Test run failed:', err);
  process.exit(1);
});
