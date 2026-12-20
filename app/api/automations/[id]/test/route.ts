import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { runWorkflowExecution } from '@/lib/workflow/engine';
import { executeWorkflow } from '@/lib/workflow-engine';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json().catch(() => ({}));

    // Execute real n8n-style workflow
    let execution = null;
    try {
      execution = await runWorkflowExecution(params.id, session.workspaceId, {
        isTestRun: true,
        allowRealSend: Boolean(body.allowRealSend),
        testRecipientOverride: body.testRecipientOverride || body.testRecipientEmail,
        trigger: 'test',
        triggerPayload: body.triggerPayload,
        targetNodeId: body.targetNodeId,
      });
    } catch (e: any) {
      console.warn('runWorkflowExecution error, trying fallback:', e.message);
      execution = await executeWorkflow(params.id, session.workspaceId, {
        isTestRun: true,
        allowRealSend: Boolean(body.allowRealSend),
        testRecipientOverride: body.testRecipientOverride || body.testRecipientEmail,
        trigger: 'manual_test',
      });
    }

    return NextResponse.json({
      success: true,
      execution,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
