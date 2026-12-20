import { NextRequest, NextResponse } from 'next/server';
import { executionStore } from '@/lib/workflow/store';
import { getExecutionLogs } from '@/lib/workflow-engine';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const workflowId = params.id;
    const realExecutions = executionStore.listExecutions(workflowId);

    // Merge with legacy logs if any
    const legacyLogs = getExecutionLogs(workflowId);
    const combined = [...realExecutions];

    for (const legacy of legacyLogs) {
      if (!combined.some((c) => c.id === legacy.id)) {
        combined.push({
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

    return NextResponse.json({
      success: true,
      executions: combined,
      total: combined.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
