import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const CreateFlowSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(''),
  trigger_type: z.string().default('google_sheets_sync'),
  trigger_config: z.record(z.any()).default({}),
  status: z.string().optional().default('active'),
  graph: z.object({
    nodes: z.array(z.any()).default([]),
    edges: z.array(z.any()).default([]),
  }).default({ nodes: [], edges: [] }),
}).passthrough();

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const flows = await db.getAutomationFlows(session.workspaceId);
  return NextResponse.json({ success: true, flows });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = CreateFlowSchema.parse(body);

    const flow = await db.createAutomationFlow({
      workspace_id: session.workspaceId,
      name: validated.name,
      description: validated.description,
      trigger_type: validated.trigger_type,
      trigger_config: validated.trigger_config,
      status: 'draft',
      graph: validated.graph,
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'automation.created',
      entity_type: 'automation_flow',
      entity_id: flow.id,
      metadata: { name: flow.name },
    });

    return NextResponse.json({ success: true, flow }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
