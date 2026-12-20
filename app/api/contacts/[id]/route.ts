import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const UpdateContactSchema = z.object({
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  status: z.enum(['pending', 'subscribed', 'unsubscribed', 'bounced', 'complained']).optional(),
  tags: z.array(z.string()).optional(),
  fresh_consent_confirmed: z.boolean().optional(),
});

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession(req);
  const contact = await db.getContact(params.id, session.workspaceId);
  if (!contact) {
    return NextResponse.json({ success: false, error: 'Contact not found' }, { status: 404 });
  }
  return NextResponse.json({ success: true, contact });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = UpdateContactSchema.parse(body);

    const existing = await db.getContact(params.id, session.workspaceId);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Contact not found' }, { status: 404 });
    }

    // Safety guardrail: cannot resubscribe an unsubscribed/bounced contact without fresh verified consent
    if (existing.status === 'unsubscribed' && validated.status === 'subscribed' && !validated.fresh_consent_confirmed) {
      return NextResponse.json(
        { success: false, error: 'Cannot resubscribe an unsubscribed user without fresh documented consent proof.' },
        { status: 400 }
      );
    }

    const updated = await db.updateContact(params.id, session.workspaceId, validated);
    return NextResponse.json({ success: true, contact: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
