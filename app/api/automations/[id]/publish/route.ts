import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { executeWorkflow, getKolkataTime } from '@/lib/workflow-engine';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json().catch(() => ({}));

    const flow = await db.getAutomationFlow(params.id, session.workspaceId);
    if (!flow) {
      return NextResponse.json({ success: false, error: 'Workflow not found' }, { status: 404 });
    }

    // Update workflow status to active
    const updated = await db.updateAutomationFlow(params.id, session.workspaceId, {
      status: 'active',
      current_version: (flow.current_version || 1) + 1,
      ...(body.graph ? { graph: body.graph } : {}),
      ...(body.name ? { name: body.name } : {}),
    });

    // Calculate next scheduled run based on trigger node configuration (intervalHours, intervalMinutes, intervalSeconds)
    const triggerNode = (updated.graph?.nodes || []).find(
      (n: any) =>
        n.type === 'schedule_trigger' ||
        n.type === 'trigger' ||
        n.data?.type === 'schedule_trigger' ||
        n.data?.type === 'trigger'
    );
    const intervalH = Number(triggerNode?.data?.config?.intervalHours ?? 1);
    const intervalM = Number(triggerNode?.data?.config?.intervalMinutes ?? 0);
    const intervalS = Number(triggerNode?.data?.config?.intervalSeconds ?? 0);
    const totalIntervalMs = Math.max((intervalH * 3600 + intervalM * 60 + intervalS) * 1000, 30 * 1000);
    const nextRun = new Date(Date.now() + totalIntervalMs);
    const nextRunFormatted = `${getKolkataTime(nextRun)} IST`;

    // Trigger initial background execution if requested
    let initialExecution = null;
    if (body.runImmediately) {
      initialExecution = await executeWorkflow(params.id, session.workspaceId, {
        isTestRun: false,
        allowRealSend: true,
        trigger: 'publish',
      });
    }

    return NextResponse.json({
      success: true,
      message: `Workflow "${updated.name}" published and activated successfully!`,
      flow: updated,
      nextScheduledRun: nextRunFormatted,
      status: 'active',
      execution: initialExecution,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
