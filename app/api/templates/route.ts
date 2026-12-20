import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const url = new URL(req.url);
    const category = url.searchParams.get('category');

    let templates = await db.getTemplates(workspaceId);
    if (category && category !== 'All') {
      templates = templates.filter((t) => t.category.toLowerCase() === category.toLowerCase());
    }

    return NextResponse.json({ success: true, data: templates });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const body = await req.json();

    if (!body.name) {
      return NextResponse.json({ success: false, error: 'Template name is required' }, { status: 400 });
    }

    const template = await db.createTemplate({
      workspace_id: workspaceId,
      name: body.name,
      description: body.description || '',
      category: body.category || 'General',
      thumbnail_url: body.thumbnail_url || 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=600&auto=format&fit=crop&q=80',
      structure_json: body.structure_json || { blocks: [] },
      html_content: body.html_content || '<div>New Template Content</div>',
      text_content: body.text_content || '',
      is_system: false,
    });

    await db.recordAudit({
      workspace_id: workspaceId,
      user_email: user?.email || 'admin@bluewave.mail',
      action: 'template.created',
      entity_type: 'template',
      entity_id: template.id,
      metadata: { name: template.name, category: template.category },
    });

    return NextResponse.json({ success: true, data: template }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
