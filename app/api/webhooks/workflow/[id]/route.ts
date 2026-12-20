import { NextRequest, NextResponse } from 'next/server';
import { runWorkflowExecution } from '@/lib/workflow/engine';
import { DEFAULT_WORKSPACE_ID } from '@/lib/db';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const workflowId = params.id;
    const body = await req.json().catch(() => ({}));
    const headers: Record<string, string> = {};
    req.headers.forEach((val, key) => {
      headers[key] = val;
    });

    const execution = await runWorkflowExecution(workflowId, DEFAULT_WORKSPACE_ID, {
      trigger: 'webhook',
      triggerPayload: {
        body,
        headers,
        receivedAt: new Date().toISOString(),
      },
      isTestRun: false,
      allowRealSend: true,
    });

    return NextResponse.json({
      success: true,
      message: 'Workflow triggered by webhook successfully',
      executionId: execution.id,
      status: execution.status,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  return NextResponse.json({
    status: 'active',
    endpoint: `/api/webhooks/workflow/${params.id}`,
    instructions: 'Send a POST request with JSON body to trigger this workflow.',
  });
}
