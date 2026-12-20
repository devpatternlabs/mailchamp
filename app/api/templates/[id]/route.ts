import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;

    const template = await db.getTemplate(params.id, workspaceId);
    if (!template) {
      return NextResponse.json({ success: false, error: 'Template not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: template });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const body = await req.json();

    const template = await db.getTemplate(params.id, workspaceId);
    if (!template) {
      return NextResponse.json({ success: false, error: 'Template not found' }, { status: 404 });
    }

    const updated = await db.updateTemplate(params.id, body);

    await db.recordAudit({
      workspace_id: workspaceId,
      user_email: user?.email || 'admin@bluewave.mail',
      action: 'template.updated',
      entity_type: 'template',
      entity_id: params.id,
      metadata: { updates: Object.keys(body) },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const PATCH = PUT;

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;

    const template = await db.getTemplate(params.id, workspaceId);
    if (!template) {
      return NextResponse.json({ success: false, error: 'Template not found' }, { status: 404 });
    }

    if (template.is_system) {
      return NextResponse.json({ success: false, error: 'System starter templates cannot be deleted.' }, { status: 403 });
    }

    await db.deleteTemplate(params.id);

    await db.recordAudit({
      workspace_id: workspaceId,
      user_email: user?.email || 'admin@bluewave.mail',
      action: 'template.deleted',
      entity_type: 'template',
      entity_id: params.id,
    });

    return NextResponse.json({ success: true, message: 'Template deleted' });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
