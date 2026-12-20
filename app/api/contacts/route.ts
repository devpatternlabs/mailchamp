import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const CreateContactSchema = z.object({
  email: z.string().email(),
  first_name: z.string().optional().default(''),
  last_name: z.string().optional().default(''),
  status: z.enum(['pending', 'subscribed', 'unsubscribed', 'bounced', 'complained']).default('subscribed'),
  tags: z.array(z.string()).default([]),
  source: z.string().default('Manual Entry'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'Explicit marketing consent confirmation is mandatory',
  }),
  consent_source: z.string().default('Operator Confirmed Consent'),
  custom_fields: z.record(z.any()).default({}),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const searchParams = req.nextUrl.searchParams;
  const status = searchParams.get('status') || undefined;
  const tag = searchParams.get('tag') || undefined;
  const search = searchParams.get('search') || undefined;

  const contacts = await db.getContacts(session.workspaceId, { status, tag, search });
  return NextResponse.json({ success: true, contacts });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = CreateContactSchema.parse(body);

    const contact = await db.createContact({
      workspace_id: session.workspaceId,
      email: validated.email,
      first_name: validated.first_name,
      last_name: validated.last_name,
      status: validated.status,
      tags: validated.tags,
      source: validated.source,
      consent_at: new Date().toISOString(),
      consent_source: validated.consent_source,
      consent_evidence: {
        verified: true,
        ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
        userAgent: req.headers.get('user-agent') || 'Browser',
        timestamp: new Date().toISOString(),
      },
      custom_fields: validated.custom_fields,
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'contact.created',
      entity_type: 'contact',
      entity_id: contact.id,
      metadata: { email: contact.email, status: contact.status },
    });

    return NextResponse.json({ success: true, contact }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
