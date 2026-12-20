import { NextRequest, NextResponse } from 'next/server';
import { updateGoogleSheetViaOAuth, clearSheetUpdates, markSpreadsheetCleared } from '@/lib/google-sheets';
import { refreshGoogleAccessToken } from '@/lib/google-auth';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { outreachStore } from '@/lib/outreach/store';

const DEFAULT_SPREADSHEET_ID = '1wP5M4xNUwyQACgxyTbKOkovYAnRVkk5smn7K3XpDJ_M';

export async function POST(req: NextRequest) {
  return handleClear(req);
}

export async function GET(req: NextRequest) {
  return handleClear(req);
}

async function handleClear(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const spreadsheetId = url.searchParams.get('spreadsheetId') || DEFAULT_SPREADSHEET_ID;
    const workflowId = url.searchParams.get('workflowId') || 'flow-ai-sheets-outreach';

    const { getSession, isPlatformAdmin } = await import('@/lib/auth');
    const session = await getSession(req);
    const isRealAdmin = session.isAdmin && isPlatformAdmin(session.email);
    const campaignId = isRealAdmin
      ? `camp-${workflowId}`
      : `camp-${session.workspaceId || (session.userId ? `ws-${session.userId}` : 'guest')}-${workflowId}`;

    // 1. Reset database / in-memory store status to PENDING
    outreachStore.resetCampaignStatus(campaignId);
    outreachStore.resetCampaignStatus(workflowId);
    if (isRealAdmin) {
      outreachStore.resetCampaignStatus(`camp-${workflowId}`);
      outreachStore.resetCampaignStatus('camp-ai-sheets-outreach');
    }

    // 2. Clear disk and memory sync caches and mark cleared to prevent stale CDN cache from resurrecting SENT
    clearSheetUpdates(spreadsheetId);
    markSpreadsheetCleared(spreadsheetId);

    // 3. Resolve OAuth access token to clear Google Sheet directly
    let accessToken: string | undefined;
    let refreshToken: string | undefined;

    const cookieHeader = req.cookies.get('bluewave_google_tokens')?.value;
    if (cookieHeader) {
      try {
        const parsed = JSON.parse(cookieHeader);
        if (parsed.access_token) accessToken = parsed.access_token;
        if (parsed.refresh_token) refreshToken = parsed.refresh_token;

        if (refreshToken && (!accessToken || (parsed.expires_at && Date.now() > parsed.expires_at - 60000))) {
          const fresh = await refreshGoogleAccessToken(refreshToken);
          if (fresh) accessToken = fresh;
        }
      } catch (_) {}
    }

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

    let remoteSheetCleared = false;
    let remoteSheetNote = '';

    if (accessToken) {
      try {
        // Clear cells C2:C20 in Google Sheet
        const blankRows = Array.from({ length: 20 }, () => ['']);
        const res = await updateGoogleSheetViaOAuth(
          accessToken,
          spreadsheetId,
          'Sheet1!C2:C21',
          blankRows
        );
        if (res.success) {
          remoteSheetCleared = true;
          remoteSheetNote = 'Google Sheet Column C (Sheet1!C2:C21) blanked out successfully';
        } else {
          remoteSheetNote = res.error || 'Remote sheet update skipped';
        }
      } catch (err: any) {
        remoteSheetNote = err.message;
      }
    } else {
      remoteSheetNote = 'Google account not connected; local tool status was reset to PENDING.';
    }

    return NextResponse.json({
      success: true,
      remoteSheetCleared,
      message: remoteSheetCleared
        ? 'Cleared Sent status in both Google Sheet and the tool!'
        : 'Tool status cleared to PENDING. If Google Sheet still has text in Column C, please clear cells in the sheet or connect Google.',
      remoteSheetNote,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
