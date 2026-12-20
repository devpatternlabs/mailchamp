import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const UpdateFlowSchema = z.object({
  name: z.string().optional(),
  description: z.string().optional(),
  trigger_type: z.string().optional(),
  trigger_config: z.record(z.any()).optional(),
  status: z.enum(['draft', 'active', 'paused']).optional(),
  graph: z.object({
    nodes: z.array(z.any()),
    edges: z.array(z.any()),
  }).optional(),
}).passthrough();

export async function GET(req: NextRequest, { params }: { params?: { id?: string } }) {
  try {
    const session = await getSession(req);
    const flowId = params?.id || 'flow-ai-sheets-outreach';
    const flow = await db.getAutomationFlow(flowId, session.workspaceId);
    if (!flow) {
      return NextResponse.json({ success: false, error: 'Automation flow not found' }, { status: 404 });
    }

    // Deep copy to prevent modifying the cached reference directly
    const flowCopy = JSON.parse(JSON.stringify(flow));

    // Ensure user's own login email is set as default sender for Gmail nodes
    if (session.email && flowCopy.graph?.nodes) {
      flowCopy.graph.nodes.forEach((node: any) => {
        if (node.data?.type === 'gmail') {
          if (!node.data.config) node.data.config = {};
          if (
            !node.data.config.senderEmail ||
            node.data.config.senderEmail === 'explorewithharizz@gmail.com' ||
            node.data.config.senderEmail === 'nammaaweb.in@gmail.com'
          ) {
            node.data.config.senderEmail = session.email;
          }
        }
      });
    }

    const enrollments = typeof (db as any).getEnrollments === 'function'
      ? await (db as any).getEnrollments(flowId, session.workspaceId)
      : [];

    return NextResponse.json({
      success: true,
      flow: flowCopy,
      enrollments,
      totalEnrolled: enrollments.length,
      activeCount: enrollments.filter((e: any) => e.status === 'active').length,
    });
  } catch (err: any) {
    console.error('Error fetching automation flow:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params?: { id?: string } }) {
  try {
    const session = await getSession(req);
    const flowId = params?.id || 'flow-ai-sheets-outreach';
    const body = await req.json();
    const validated = UpdateFlowSchema.parse(body);

    const updated = await db.updateAutomationFlow(flowId, session.workspaceId, validated);
    return NextResponse.json({ success: true, flow: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
