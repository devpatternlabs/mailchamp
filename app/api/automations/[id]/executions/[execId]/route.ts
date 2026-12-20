import { NextRequest, NextResponse } from 'next/server';
import { executionStore } from '@/lib/workflow/store';
import { getExecutionLogById } from '@/lib/workflow-engine';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string; execId: string } }
) {
  try {
    const execution = executionStore.getExecution(params.execId);
    if (execution) {
      return NextResponse.json({ success: true, execution });
    }

    const legacy = getExecutionLogById(params.execId);
    if (legacy) {
      return NextResponse.json({ success: true, execution: legacy });
    }

    return NextResponse.json({ success: false, error: 'Execution not found' }, { status: 404 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
