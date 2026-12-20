async function checkModal() {
  const [sheetRes, contactsRes] = await Promise.all([
    fetch('https://bluewavw.vercel.app/api/google/sheets/preview').then(r => r.json()),
    fetch('https://bluewavw.vercel.app/api/outreach/flow-ai-sheets-outreach/contacts').then(r => r.json()),
  ]);

  console.log('--- Modal Leads View Simulation ---');
  sheetRes.rows.forEach(r => {
    const raw = r.raw || {};
    const email = (raw['Mail ID'] || raw['mail id'] || raw.email || raw.Email || r.email || '').toLowerCase().trim();
    const matched = contactsRes.contacts?.find(c => c.normalized_email === email);
    const status = matched?.status || r.sentStatus || r.initialEmailStatus || raw.Sent || raw.Status || 'PENDING';
    const company = raw.Company || raw.company || raw.Organization || raw.Name || r.name || '—';
    const info = raw.info || raw.Info || raw['Business Information'] || raw['business information'] || raw.service || raw.Service || r.businessInfo || '—';
    console.log(`Lead: ${r.name} | Email: ${email} | Company: ${company} | Business Info: ${info} | Status: ${status} | Subject: "${matched?.subject || '—'}"`);
  });
}
checkModal().catch(console.error);
