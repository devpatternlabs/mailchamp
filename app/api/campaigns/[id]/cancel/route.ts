import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const campaign = await db.getCampaign(params.id, session.workspaceId);
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    if (campaign.status === 'completed') {
      return NextResponse.json({ success: false, error: 'Cannot cancel a campaign that has already finished delivery.' }, { status: 400 });
    }

    const updated = await db.updateCampaign(params.id, session.workspaceId, {
      status: 'cancelled',
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'campaign.cancelled',
      entity_type: 'campaign',
      entity_id: params.id,
      metadata: { previousStatus: campaign.status },
    });

    return NextResponse.json({ success: true, message: 'Campaign has been cancelled.', campaign: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
