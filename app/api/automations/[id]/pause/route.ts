import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const updated = await db.updateAutomationFlow(params.id, session.workspaceId, {
      status: 'paused',
    });

    return NextResponse.json({
      success: true,
      message: `Workflow "${updated.name}" is now paused.`,
      flow: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
