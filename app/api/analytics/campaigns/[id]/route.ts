import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession(req);
  const campaign = await db.getCampaign(params.id, session.workspaceId);
  if (!campaign) {
    return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
  }

  const recipients = await db.getRecipients(params.id, session.workspaceId);
  const events = await db.getEventsForCampaign(params.id, session.workspaceId);

  const total = recipients.length;
  const delivered = recipients.filter((r) => ['delivered', 'opened', 'clicked'].includes(r.status)).length;
  const opened = recipients.filter((r) => ['opened', 'clicked'].includes(r.status)).length;
  const clicked = recipients.filter((r) => r.status === 'clicked').length;
  const bounced = recipients.filter((r) => r.status === 'bounced').length;
  const complained = recipients.filter((r) => r.status === 'complained').length;
  const unsubscribed = events.filter((e) => e.event_type === 'unsubscribed').length;

  return NextResponse.json({
    success: true,
    campaignId: campaign.id,
    campaignName: campaign.name,
    status: campaign.status,
    metrics: {
      totalRecipients: total,
      deliveredCount: delivered,
      deliveryRate: total > 0 ? ((delivered / total) * 100).toFixed(1) + '%' : '0%',
      openedCount: opened,
      openRate: delivered > 0 ? ((opened / delivered) * 100).toFixed(1) + '%' : '0%',
      clickedCount: clicked,
      clickRate: delivered > 0 ? ((clicked / delivered) * 100).toFixed(1) + '%' : '0%',
      bouncedCount: bounced,
      bounceRate: total > 0 ? ((bounced / total) * 100).toFixed(1) + '%' : '0%',
      unsubscribedCount: unsubscribed,
      complainedCount: complained,
    },
    recentEvents: events.slice(0, 50),
  });
}
