import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { runWorkflowExecution } from '@/lib/workflow/engine';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json().catch(() => ({}));

    const execution = await runWorkflowExecution(params.id, session.workspaceId, {
      isTestRun: false,
      allowRealSend: true,
      trigger: body.trigger || 'manual',
      triggerPayload: body.triggerPayload,
      targetNodeId: body.targetNodeId,
    });

    return NextResponse.json({
      success: true,
      execution,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
