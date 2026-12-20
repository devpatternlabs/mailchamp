import { NextRequest, NextResponse } from 'next/server';
import { outreachStore } from '@/lib/outreach/store';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { getSession, isPlatformAdmin } = await import('@/lib/auth');
    const session = await getSession(req);
    const workflowId = params.id || 'flow-ai-sheets-outreach';

    // For the main turnkey outreach workflow, use the primary campaign
    const isTurnkeyFlow = workflowId === 'flow-ai-sheets-outreach' || workflowId.includes('ai-sheets-outreach');
    const isRealAdmin = session.isAdmin && isPlatformAdmin(session.email);
    const campaignId = (isRealAdmin || isTurnkeyFlow)
      ? `camp-flow-ai-sheets-outreach`
      : `camp-${session.workspaceId || (session.userId ? `ws-${session.userId}` : 'guest')}-${workflowId}`;

    let campaign = outreachStore.getCampaign(campaignId);

    if (!campaign) {
      campaign = outreachStore.upsertCampaign({
        id: campaignId,
        workflow_id: workflowId,
        sender_connection_id: `conn-${session.workspaceId || session.userId || 'guest'}`,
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

    // Sync with live Google Sheet
    const urlParam = req.nextUrl?.searchParams?.get('url')?.trim();
    const sheetSource = outreachStore.getSheetSource(campaignId) || outreachStore.getSheetSource(workflowId);
    const { extractSpreadsheetId, fetchGoogleSheetCSV, parseSheetRows, isSpreadsheetCleared } = await import('@/lib/google-sheets');
    
    let spreadsheetId = urlParam ? extractSpreadsheetId(urlParam) : (sheetSource?.spreadsheet_id || '');
    if (!spreadsheetId) {
      spreadsheetId = '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M';
    }

    const hasValidSheet = Boolean(
      spreadsheetId &&
      spreadsheetId.trim().length > 5
    );

    if (hasValidSheet) {
      try {
        outreachStore.upsertSheetSource({
          id: `src-${campaign.id}`,
          workflow_id: campaign.workflow_id,
          spreadsheet_id: spreadsheetId,
          sheet_tab_id: '0',
          sheet_name: 'Sheet1',
          column_mapping: {
            name: 'Name',
            email: 'Mail ID',
            company: 'Company',
            info: 'Business Information',
            status: 'Sent',
          },
          last_sync_at: new Date().toISOString(),
        });
        const sheetResult = await fetchGoogleSheetCSV(spreadsheetId, sheetSource?.sheet_tab_id || '0');
        const csvContent = typeof sheetResult === 'string' ? sheetResult : sheetResult.csvText;
        const { rows } = parseSheetRows(csvContent, spreadsheetId);
        const rawContacts = rows.map((r) => ({
          email: r.raw?.['Mail ID'] || r.email,
          name: r.raw?.['Name'] || r.name,
          company: r.raw?.['Company'] || r.company,
          info: r.raw?.['info'] || r.raw?.['Info'] || r.businessInfo,
          website: r.raw?.['Website'] || r.website,
          sourceRow: r.rowIndex,
          existingStatus: r.raw?.['Sent'] || r.sentStatus || '',
        }));
        outreachStore.ingestContactsFromSheet(campaign.id, rawContacts);
      } catch (e: any) {
        console.warn('Live contacts sheet sync notice:', e.message);
        try {
          const publicUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=0`;
          const rawRes = await fetch(publicUrl, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BluewaveAutomation/2.0' },
            cache: 'no-store',
          });
          if (rawRes.ok) {
            const rawCsv = await rawRes.text();
            const { rows } = parseSheetRows(rawCsv, spreadsheetId);
            const rawContacts = rows.map((r) => ({
              email: r.raw?.['Mail ID'] || r.email,
              name: r.raw?.['Name'] || r.name,
              company: r.raw?.['Company'] || r.company,
              info: r.raw?.['info'] || r.raw?.['Info'] || r.businessInfo,
              website: r.raw?.['Website'] || r.website,
              sourceRow: r.rowIndex,
              existingStatus: r.raw?.['Sent'] || r.sentStatus || '',
            }));
            outreachStore.ingestContactsFromSheet(campaign.id, rawContacts);
          }
        } catch (fallbackErr: any) {
          console.warn('Fallback public sheet sync notice:', fallbackErr.message);
        }
      }
    }

    let contacts = hasValidSheet ? outreachStore.getContacts(campaign.id) : [];
    if (hasValidSheet && contacts.length === 0) {
      try {
        const publicUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=0`;
        const rawRes = await fetch(publicUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) BluewaveAutomation/2.0' },
          cache: 'no-store',
        });
        if (rawRes.ok) {
          const rawCsv = await rawRes.text();
          const { rows } = parseSheetRows(rawCsv, spreadsheetId);
          const rawContacts = rows.map((r) => ({
            email: r.raw?.['Mail ID'] || r.email,
            name: r.raw?.['Name'] || r.name,
            company: r.raw?.['Company'] || r.company,
            info: r.raw?.['info'] || r.raw?.['Info'] || r.businessInfo,
            website: r.raw?.['Website'] || r.website,
            sourceRow: r.rowIndex,
            existingStatus: r.raw?.['Sent'] || r.sentStatus || '',
          }));
          outreachStore.ingestContactsFromSheet(campaign.id, rawContacts);
          contacts = outreachStore.getContacts(campaign.id);
        }
      } catch (_) {}
    }

    const stats = hasValidSheet ? outreachStore.getCampaignStats(campaign.id) : {
      total: 0,
      pending: 0,
      processing: 0,
      sent: 0,
      failed: 0,
      draft: 0,
      syncPending: 0,
      skipped: 0,
      suppressed: 0,
      dailyLimit: 100,
      sentToday: 0,
      dailyRemaining: 100,
      lastSuccessfulSend: null,
      nextAllowedSendAt: null,
    };

    const { db } = await import('@/lib/db');
    const provider = await db.getEmailProvider(session.workspaceId || 'ws-bluewave-default-001');
    const googleCookie = req.cookies.get('bluewave_google_tokens')?.value;
    const appPassCookie = req.cookies.get('bluewave_app_password')?.value;
    let hasCookieAppPass = false;
    if (appPassCookie) {
      try {
        const parsed = JSON.parse(decodeURIComponent(appPassCookie));
        if (parsed.email && parsed.pass && parsed.pass.length >= 8) hasCookieAppPass = true;
      } catch (_) {}
    }

    const hasOAuth = Boolean(googleCookie || provider?.gmail_oauth_access_token || provider?.gmail_oauth_refresh_token);
    const hasAppPassword = Boolean(
      hasCookieAppPass ||
      (provider?.smtp_pass &&
      provider.smtp_pass !== 'vapfrguoaftfrghu' &&
      provider.smtp_pass.length >= 8)
    );
    const googleConnected = hasOAuth || hasAppPassword;

    return NextResponse.json({
      success: true,
      campaign,
      contacts,
      stats,
      googleConnected,
      connectionType: hasOAuth ? 'oauth' : (hasAppPassword ? 'app_password' : null),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
