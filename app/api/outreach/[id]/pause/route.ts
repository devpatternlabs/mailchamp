import { NextRequest, NextResponse } from 'next/server';
import { outreachStore } from '@/lib/outreach/store';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const workflowId = params.id || 'flow-ai-sheets-outreach';
    const campaign = outreachStore.getCampaignByWorkflowId(workflowId);
    if (campaign) {
      outreachStore.updateCampaign(campaign.id, { campaign_status: 'paused' });
    }
    await db.updateAutomationFlow(workflowId, DEFAULT_WORKSPACE_ID, { status: 'paused' }).catch(() => null);

    return NextResponse.json({ success: true, status: 'paused' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
