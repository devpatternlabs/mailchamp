import { NextRequest, NextResponse } from 'next/server';
import { executionStore } from '@/lib/workflow/store';
import { getExecutionLogs } from '@/lib/workflow-engine';
import { outreachStore } from '@/lib/outreach/store';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req).catch(() => null);
    const workspaceId = session?.workspaceId || DEFAULT_WORKSPACE_ID;
    const workflowId = params.id || 'flow-ai-sheets-outreach';

    // 1. Executions (Actual runs only)
    const realExecutions = executionStore.listExecutions(workflowId);
    const legacyLogs = getExecutionLogs(workflowId);
    const combinedExecutions = [...realExecutions];

    for (const legacy of legacyLogs) {
      if (!combinedExecutions.some((c) => c.id === legacy.id)) {
        combinedExecutions.push({
          id: legacy.id,
          workflowId: legacy.workflowId,
          workflowName: legacy.workflowName,
          workspaceId: legacy.workspaceId,
          status: legacy.status === 'success' ? 'success' : legacy.status === 'failed' ? 'failed' : 'running',
          trigger: legacy.trigger as any,
          startedAt: legacy.startedAt,
          completedAt: legacy.completedAt,
          durationMs: legacy.durationMs,
          timezone: legacy.timezone,
          stats: {
            itemsIn: legacy.stats.totalLeads,
            itemsOut: legacy.stats.emailsSent,
            emailsSent: legacy.stats.emailsSent,
            draftsCreated: 0,
            errorsCount: legacy.stats.emailsFailed,
          },
          nodeResults: {},
          logs: legacy.logs,
        });
      }
    }

    const totalExecutions = combinedExecutions.length;
    const successfulExecutions = combinedExecutions.filter((e) => e.status === 'success').length;
    const failedExecutions = combinedExecutions.filter((e) => e.status === 'failed').length;
    const successRate = totalExecutions > 0 ? Math.round((successfulExecutions / totalExecutions) * 100) : 0;

    // 2. Outreach Contacts & Emails Processed (Actual data only)
    const { isPlatformAdmin } = await import('@/lib/auth');
    const isRealAdmin = session.isAdmin && isPlatformAdmin(session.email);
    const campaignId = isRealAdmin
      ? `camp-${workflowId}`
      : `camp-${session.workspaceId || (session.userId ? `ws-${session.userId}` : 'guest')}-${workflowId}`;
    const outreachCampaign = outreachStore.getCampaign(campaignId) || (isRealAdmin ? outreachStore.getCampaignByWorkflowId(workflowId) : null);
    const activeCampaignId = outreachCampaign?.id || campaignId;
    const contacts = outreachStore.getContacts(activeCampaignId);
    
    // Unique customers represents actual unique contacts, starting at 0 for new accounts
    const uniqueCustomerEmails = new Set<string>();
    contacts.forEach((c) => {
      if (c.normalized_email) uniqueCustomerEmails.add(c.normalized_email);
    });
    const totalCustomers = uniqueCustomerEmails.size;

    // Emails Processed represents actual successfully sent emails
    const sentContactsCount = contacts.filter((c) => c.status === 'SENT').length;
    const executionSentCount = combinedExecutions.reduce((acc, e) => acc + (e.stats?.emailsSent || 0), 0);
    const emailsProcessed = Math.max(sentContactsCount, executionSentCount);

    // 3. Social Media Likes
    // Fetched from real connected platforms (e.g. Twitter/LinkedIn). Since none is connected by default:
    // Starting value is 0 with status "Not Connected", never invented numbers!
    const likes = {
      count: 0,
      connected: false,
      platform: 'Social Integrations',
      status: 'Not Connected',
      info: 'Connect a social integration (LinkedIn, Twitter/X) to pull real engagement likes.',
    };

    // 4. Time series chart data (Only populated when actual executions exist)
    const chartData = combinedExecutions.map((e, idx) => ({
      index: idx + 1,
      id: e.id,
      timestamp: e.startedAt,
      timeLabel: new Date(e.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      emailsSent: e.stats?.emailsSent || 0,
      itemsIn: e.stats?.itemsIn || 0,
      durationSeconds: Number(((e.durationMs || 0) / 1000).toFixed(1)),
      status: e.status,
    })).reverse();

    return NextResponse.json({
      success: true,
      workflowId,
      workspaceId,
      metrics: {
        emailsProcessed,
        likes: likes.count,
        likesDetails: likes,
        totalCustomers,
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        successRate,
      },
      chartData,
      recentExecutions: combinedExecutions.slice(0, 10),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
