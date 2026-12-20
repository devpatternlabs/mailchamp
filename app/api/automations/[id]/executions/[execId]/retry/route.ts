import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { runWorkflowExecution } from '@/lib/workflow/engine';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string; execId: string } }
) {
  try {
    const session = await getSession(req);
    const body = await req.json().catch(() => ({}));

    // Retries the execution
    const execution = await runWorkflowExecution(params.id, session.workspaceId, {
      isTestRun: Boolean(body.isTestRun),
      allowRealSend: Boolean(body.allowRealSend ?? true),
      trigger: 'retry',
    });

    return NextResponse.json({
      success: true,
      execution,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
