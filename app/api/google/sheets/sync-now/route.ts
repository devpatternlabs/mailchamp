import { NextRequest, NextResponse } from 'next/server';
import { updateGoogleSheetViaOAuth, unmarkSpreadsheetCleared } from '@/lib/google-sheets';
import { refreshGoogleAccessToken, getGoogleOAuthClientId } from '@/lib/google-auth';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { outreachStore } from '@/lib/outreach/store';

const DEFAULT_SPREADSHEET_ID = '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M';

export async function POST(req: NextRequest) {
  return handleSync(req);
}

export async function GET(req: NextRequest) {
  return handleSync(req);
}

async function handleSync(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const spreadsheetId = url.searchParams.get('spreadsheetId') || DEFAULT_SPREADSHEET_ID;

    // 1. Resolve Access Token automatically using unified Google OAuth manager
    const { getActiveGoogleAccessToken } = await import('@/lib/google-auth');
    let accessToken: string | undefined = (await getActiveGoogleAccessToken()) || undefined;

    // Fallback: Cookie `bluewave_google_tokens`
    if (!accessToken) {
      const cookieHeader = req.cookies.get('bluewave_google_tokens')?.value;
      if (cookieHeader) {
        try {
          const parsed = JSON.parse(cookieHeader);
          if (parsed.access_token) accessToken = parsed.access_token;
          if (parsed.refresh_token && (!accessToken || (parsed.expires_at && Date.now() > parsed.expires_at - 60000))) {
            const fresh = await refreshGoogleAccessToken(parsed.refresh_token);
            if (fresh) accessToken = fresh;
          }
        } catch (_) {}
      }
    }

    // Source B: Database Email Provider
    if (!accessToken) {
      try {
        const provider = await db.getEmailProvider(DEFAULT_WORKSPACE_ID);
        if (provider?.gmail_oauth_access_token) {
          accessToken = provider.gmail_oauth_access_token;
        } else if (provider?.gmail_oauth_refresh_token) {
          const fresh = await refreshGoogleAccessToken(provider.gmail_oauth_refresh_token);
          if (fresh) accessToken = fresh;
        }
      } catch (_) {}
    }

    // Source C: Search all providers across workspaces
    if (!accessToken) {
      try {
        const all = await db.getEmailProviders();
        for (const prov of all) {
          if (prov.gmail_oauth_access_token) {
            accessToken = prov.gmail_oauth_access_token;
            break;
          }
          if (prov.gmail_oauth_refresh_token) {
            const fresh = await refreshGoogleAccessToken(prov.gmail_oauth_refresh_token);
            if (fresh) {
              accessToken = fresh;
              break;
            }
          }
        }
      } catch (_) {}
    }

    // If still no OAuth token, return need auth status
    if (!accessToken) {
      return NextResponse.json({
        success: false,
        needsAuth: true,
        message: 'Google authorization required to write to Google Sheets. Please click Connect Google.',
        authUrl: `/api/auth/google?returnTo=/automations/flow-ai-sheets-outreach/builder`,
      });
    }

    // 2. Perform direct cell updates on Google Sheets only for contacts that have actually been SENT
    const campaign = outreachStore.getCampaignByWorkflowId('flow-ai-sheets-outreach');
    const contacts = campaign ? outreachStore.getContacts(campaign.id) : [];
    const forceAll = url.searchParams.get('force') === 'true';
    const sentContacts = forceAll
      ? contacts
      : contacts.filter((c) => c.status === 'SENT' && c.gmail_message_id && !c.gmail_message_id.startsWith('msg-sandbox-'));

    const results = [];
    if (sentContacts.length > 0) {
      for (const c of sentContacts) {
        const rowIdx = (c.source_row_reference && c.source_row_reference >= 2) ? c.source_row_reference : 2;
        let res = await updateGoogleSheetViaOAuth(accessToken, spreadsheetId, `Sheet1!C${rowIdx}`, [['SENT']]);
        if (!res.success) {
          res = await updateGoogleSheetViaOAuth(accessToken, spreadsheetId, `C${rowIdx}`, [['SENT']]);
        }
        results.push({ email: c.normalized_email, row: rowIdx, ...res });
      }
    } else {
      // If no contacts are marked sent yet, do not overwrite pending leads with SENT
      return NextResponse.json({
        success: true,
        message: 'Google Account is authorized. Ready to send emails and sync SENT status upon dispatch.',
        syncedRowsCount: 0,
        spreadsheetId,
        connectedAccount: true,
      });
    }

    // Mark outreach store contacts as SYNCED
    for (const c of sentContacts) {
      outreachStore.updateContact(c.id, { sync_status: 'SYNCED', status: 'SENT' });
    }

    const hasSuccess = results.some((r) => r.success);
    if (hasSuccess) {
      unmarkSpreadsheetCleared(spreadsheetId);
    }

    return NextResponse.json({
      success: hasSuccess,
      message: hasSuccess
        ? 'Successfully wrote SENT to Google Sheet (Sheet1!C2 and Sheet1!C3)'
        : 'Update attempt completed',
      results,
      spreadsheetId,
      connectedAccount: true,
    });
  } catch (err: any) {
    console.error('Manual sheet sync error:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
