import { NextRequest, NextResponse } from 'next/server';
import { OutreachRunner } from '@/lib/outreach/runner';
import { outreachStore } from '@/lib/outreach/store';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { getSession, isPlatformAdmin } = await import('@/lib/auth');
    const session = await getSession(req);
    const body = await req.json().catch(() => ({}));
    const workflowId = params.id || 'flow-ai-sheets-outreach';

    const isTurnkeyFlow = workflowId === 'flow-ai-sheets-outreach' || workflowId.includes('ai-sheets-outreach');
    const isRealAdmin = session.isAdmin && isPlatformAdmin(session.email);
    const campaignId = (isRealAdmin || isTurnkeyFlow)
      ? `camp-flow-ai-sheets-outreach`
      : `camp-${session.workspaceId || (session.userId ? `ws-${session.userId}` : 'guest')}-${workflowId}`;

    // Extract Google Access & Refresh Tokens, and Gmail App Password from cookie or body
    const googleTokensCookie = req.cookies.get('bluewave_google_tokens')?.value;
    const appPasswordCookie = req.cookies.get('bluewave_app_password')?.value;
    let googleAccessToken: string | undefined = body.googleAccessToken;
    let googleRefreshToken: string | undefined = body.googleRefreshToken;
    let appPassword: { email?: string; pass?: string; name?: string } | undefined = body.appPassword;

    if (!appPassword && appPasswordCookie) {
      try {
        appPassword = JSON.parse(decodeURIComponent(appPasswordCookie));
      } catch (_) {}
    }

    if (googleTokensCookie) {
      try {
        const parsed = JSON.parse(googleTokensCookie);
        if (parsed.refresh_token) {
          googleRefreshToken = googleRefreshToken || parsed.refresh_token;
        }
        if (parsed.access_token && !googleAccessToken) {
          googleAccessToken = parsed.access_token;
        }
        if (googleRefreshToken && (!googleAccessToken || Date.now() > (parsed.expires_at || 0) - 60000)) {
          const { refreshGoogleAccessToken } = await import('@/lib/google-auth');
          const fresh = await refreshGoogleAccessToken(googleRefreshToken);
          if (fresh) googleAccessToken = fresh;
        }
      } catch (_) {}
    }

    if (!googleAccessToken && googleRefreshToken) {
      try {
        const { refreshGoogleAccessToken } = await import('@/lib/google-auth');
        const fresh = await refreshGoogleAccessToken(googleRefreshToken);
        if (fresh) googleAccessToken = fresh;
      } catch (_) {}
    }

    if (!googleAccessToken) {
      try {
        const { getActiveGoogleAccessToken } = await import('@/lib/google-auth');
        const resolved = await getActiveGoogleAccessToken(undefined, session.workspaceId);
        if (resolved) googleAccessToken = resolved;
      } catch (_) {}
    }

    const result = await OutreachRunner.runTick(workflowId, {
      campaignId,
      senderEmail: session.email,
      allowRealSend: Boolean(body.allowRealSend ?? true),
      force: Boolean(body.force ?? false),
      testRecipientOverride: body.testRecipientOverride,
      googleAccessToken,
      googleRefreshToken,
      appPassword,
    });

    const campaign = outreachStore.getCampaign(campaignId) || outreachStore.getCampaignByWorkflowId(workflowId);
    const stats = campaign ? outreachStore.getCampaignStats(campaign.id) : null;

    return NextResponse.json({
      success: true,
      result,
      stats,
    });
  } catch (err: any) {
    console.error('Error executing outreach tick:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
