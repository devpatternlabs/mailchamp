import { NextRequest, NextResponse } from 'next/server';
import { outreachStore } from '@/lib/outreach/store';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const workflowId = params.id || 'flow-ai-sheets-outreach';
    const body = await req.json().catch(() => ({}));

    let campaign = outreachStore.getCampaignByWorkflowId(workflowId);
    if (!campaign) {
      campaign = outreachStore.upsertCampaign({
        id: `camp-${workflowId}`,
        workflow_id: workflowId,
        sender_connection_id: 'conn-default',
        campaign_status: 'active',
        approval_status: body.approved ? 'approved' : 'draft_only',
        min_send_interval_ms: 10000,
        next_allowed_send_at: new Date(Date.now() - 15000).toISOString(),
        daily_send_limit: 100,
        sent_today: 0,
        email_prompt: 'Draft high-value personalized B2B outreach focusing on scalability and revenue growth.',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } else {
      const approvalStatus = body.approved === false ? 'draft_only' : 'approved';
      campaign = outreachStore.updateCampaign(campaign.id, {
        approval_status: approvalStatus,
      })!;
    }

    return NextResponse.json({
      success: true,
      approval_status: campaign.approval_status,
      campaign,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
