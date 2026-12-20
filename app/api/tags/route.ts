import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;

    const tags = await db.getTags(workspaceId);
    const contacts = await db.getContacts(workspaceId);

    // Recalculate live subscriber counts for tags
    const enriched = tags.map((t) => {
      const count = contacts.filter((c) => c.tags?.includes(t.name)).length;
      return { ...t, subscriber_count: count };
    });

    return NextResponse.json({ success: true, data: enriched });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const body = await req.json();

    if (!body.name || !body.name.trim()) {
      return NextResponse.json({ success: false, error: 'Tag name is required' }, { status: 400 });
    }

    const tag = await db.createTag(workspaceId, body.name.trim(), body.color || '#155DFC');

    await db.recordAudit({
      workspace_id: workspaceId,
      user_email: user?.email || 'admin@bluewave.mail',
      action: 'tag.created',
      entity_type: 'tag',
      entity_id: tag.id,
      metadata: { name: tag.name },
    });

    return NextResponse.json({ success: true, data: tag }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
