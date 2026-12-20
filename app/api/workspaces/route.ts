import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const CreateWorkspaceSchema = z.object({
  name: z.string().min(2).max(100),
  postal_address: z.string().min(5),
  default_from_name: z.string().default('Bluewave Team'),
  default_from_email: z.string().email(),
  plan: z.enum(['starter', 'growth', 'studio', 'scale']).default('studio'),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const workspaces = await db.getWorkspaces();
  return NextResponse.json({ success: true, workspaces, currentWorkspaceId: session.workspaceId });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = CreateWorkspaceSchema.parse(body);

    const newWs = {
      id: `ws-${Date.now()}`,
      name: validated.name,
      postal_address: validated.postal_address,
      default_from_name: validated.default_from_name,
      default_from_email: validated.default_from_email,
      plan: validated.plan,
      monthly_send_limit: validated.plan === 'scale' ? 250000 : 50000,
      monthly_sends_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    // Store workspace
    const ws = await db.updateWorkspace(newWs.id, newWs);
    // Add owner
    await db.addMember({
      workspace_id: newWs.id,
      user_id: session.userId,
      user_email: session.email,
      role: 'owner',
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, workspace: ws }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
