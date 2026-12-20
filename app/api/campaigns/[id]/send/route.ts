import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { db } from '@/lib/db';
import { QueueService } from '@/lib/queue';
import { getGoogleTokensFromRequest } from '@/lib/google-auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const cookieTokens = getGoogleTokensFromRequest(req);

    let body: any = {};
    try {
      body = await req.json();
    } catch {}

    // Hydrate campaign in serverless instance if created on another lambda
    const existing = await db.getCampaign(params.id, session.workspaceId);
    if (!existing && body?.campaignData) {
      await db.createCampaign({
        id: params.id,
        workspace_id: session.workspaceId,
        name: body.campaignData.name || 'Campaign',
        subject: body.campaignData.subject || 'Bluewave Campaign',
        from_name: body.campaignData.from_name || 'Bluewave Team',
        from_email: body.campaignData.from_email || cookieTokens?.email || session.email || '',
        segment_id: body.campaignData.segment_id || 'all',
        segment_rules: {},
        html_body: body.campaignData.html_body || '<p>Hello</p>',
        text_body: body.campaignData.text_body || '',
        status: 'draft',
      } as any);
    }

    const result = await QueueService.processCampaignSend(session.workspaceId, params.id, {
      googleAccessToken: cookieTokens?.access_token,
      googleRefreshToken: cookieTokens?.refresh_token,
      googleEmail: cookieTokens?.email,
    });

    return NextResponse.json({
      success: true,
      message: `Campaign delivery initiated. ${result.sentCount} sent, ${result.skippedCount} skipped (unsubscribed/suppressed).`,
      result,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
