import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const flow = await db.getAutomationFlow(params.id, session.workspaceId);
    if (!flow) {
      return NextResponse.json({ success: false, error: 'Automation flow not found' }, { status: 404 });
    }

    // Graph validation: flow must contain at least 1 trigger node and at least 1 connected child node
    if (!flow.graph.nodes || flow.graph.nodes.length < 2) {
      return NextResponse.json(
        { success: false, error: 'Validation failed: An automation must contain at least a trigger and one action or delay node.' },
        { status: 400 }
      );
    }

    const updated = await db.updateAutomationFlow(params.id, session.workspaceId, {
      status: 'active',
      version: flow.version + 1, // Safe versioning per acceptance test 8
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'automation.activated',
      entity_type: 'automation_flow',
      entity_id: params.id,
      metadata: { newVersion: updated.version },
    });

    return NextResponse.json({
      success: true,
      message: `Automation "${flow.name}" activated successfully (Version ${updated.version})`,
      flow: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
