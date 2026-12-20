import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession(req);
  const contact = await db.getContact(params.id, session.workspaceId);

  if (!contact) {
    return NextResponse.json({ success: false, error: 'Contact not found' }, { status: 404 });
  }

  await db.unsubscribeContact(contact.email, session.workspaceId, 'Manual operator unsubscribe');

  await db.recordAudit({
    workspace_id: session.workspaceId,
    user_email: session.email,
    action: 'contact.unsubscribed',
    entity_type: 'contact',
    entity_id: contact.id,
    metadata: { email: contact.email },
  });

  return NextResponse.json({ success: true, message: `Contact ${contact.email} has been unsubscribed and added to suppressions.` });
}
