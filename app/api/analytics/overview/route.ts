import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { executionStore } from '@/lib/workflow/store';
import { outreachStore } from '@/lib/outreach/store';

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!session.userId || !session.workspaceId) {
    return NextResponse.json(
      { success: false, error: 'Authentication required to access workspace analytics.' },
      { status: 401 }
    );
  }

  const workspaceId = session.workspaceId;

  // 1. Scoped contacts & suppressions
  const contacts = await db.getContacts(workspaceId);
  const campaigns = await db.getCampaigns(workspaceId);
  const suppressions = await db.getSuppressions(workspaceId);

  // 2. Scoped executions strictly for this workspace
  const workspaceExecutions = executionStore.listExecutions({ workspaceId });
  const totalExecutions = workspaceExecutions.length;
  const successfulExecutions = workspaceExecutions.filter((e) => e.status === 'success').length;
  const failedExecutions = workspaceExecutions.filter((e) => e.status === 'failed').length;

  // 3. Scoped outreach records
  const campaignId = `camp-${workspaceId}-flow-ai-sheets-outreach`;
  const outreachContacts = outreachStore.getContacts(campaignId);
  const uniqueOutreachEmails = new Set(outreachContacts.map((c) => c.normalized_email));
  const totalCustomers = Math.max(contacts.length, uniqueOutreachEmails.size);

  const activeContacts = contacts.filter((c) => c.status === 'subscribed');
  const unsubscribedContacts = contacts.filter((c) => c.status === 'unsubscribed');
  const bouncedContacts = contacts.filter((c) => c.status === 'bounced');

  // 4. Real send counts
  const outreachSent = outreachContacts.filter((c) => c.status === 'SENT');
  const dbMessages = await db.getEmailMessages(workspaceId);
  const dbSent = dbMessages.filter((m) => m.status === 'sent');
  const emailsProcessed = outreachSent.length + dbSent.length;

  // 5. Real 7-day delivery trajectory from confirmed timestamped records
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyCounts: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  
  const allSentRecords = [
    ...outreachSent.map((c) => c.sent_at || c.updated_at),
    ...dbSent.map((m) => m.sent_at || m.created_at),
  ];

  allSentRecords.forEach((ts) => {
    if (ts) {
      const day = daysOfWeek[new Date(ts).getDay()];
      if (day && dailyCounts[day] !== undefined) {
        dailyCounts[day] += 1;
      }
    }
  });

  const dailyTrajectory = [
    { day: 'Mon', count: dailyCounts.Mon },
    { day: 'Tue', count: dailyCounts.Tue },
    { day: 'Wed', count: dailyCounts.Wed },
    { day: 'Thu', count: dailyCounts.Thu },
    { day: 'Fri', count: dailyCounts.Fri },
    { day: 'Sat', count: dailyCounts.Sat },
    { day: 'Sun', count: dailyCounts.Sun },
  ];

  let totalDelivered = emailsProcessed;
  let totalOpened = 0;
  let totalClicked = 0;

  for (const c of campaigns) {
    totalDelivered += c.delivered_count || 0;
    totalOpened += c.opened_count || 0;
    totalClicked += c.clicked_count || 0;
  }

  const avgOpenRate = totalDelivered > 0 ? `${((totalOpened / totalDelivered) * 100).toFixed(1)}%` : 'N/A';
  const avgClickRate = totalDelivered > 0 ? `${((totalClicked / totalDelivered) * 100).toFixed(1)}%` : 'N/A';

  return NextResponse.json({
    success: true,
    overview: {
      emailsProcessed,
      likes: 0,
      likesStatus: 'Not Connected',
      totalCustomers,
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      totalContacts: totalCustomers,
      activeSubscribers: activeContacts.length,
      unsubscribedCount: unsubscribedContacts.length,
      bouncedCount: bouncedContacts.length,
      suppressionsCount: suppressions.length,
      totalCampaigns: campaigns.length,
      totalDelivered,
      avgOpenRate,
      avgClickRate,
      dailyTrajectory,
      trackingNote: 'Deliverability and engagement figures reflect confirmed database records. Privacy extensions and image blocking may affect open tracking accuracy.',
    },
  });
}
