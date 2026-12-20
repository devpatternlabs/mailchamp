import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { z } from 'zod';

const FormSubscribeSchema = z.object({
  email: z.string().email(),
  first_name: z.string().optional().default(''),
  tag: z.string().optional().default('Web Signup'),
  consent: z.boolean().refine((val) => val === true, {
    message: 'Marketing consent confirmation required.',
  }),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const validated = FormSubscribeSchema.parse(body);

    const workspaceId = DEFAULT_WORKSPACE_ID;

    // Check if email is already in suppression list
    const suppressed = await db.isSuppressed(workspaceId, validated.email);
    if (suppressed) {
      return NextResponse.json(
        { success: false, error: 'This email address is suppressed. Contact support to resubscribe.' },
        { status: 400 }
      );
    }

    const existing = await db.getContactByEmail(validated.email, workspaceId);
    if (existing) {
      return NextResponse.json({
        success: true,
        message: 'You are already subscribed to this newsletter!',
        contact: existing,
      });
    }

    const contact = await db.createContact({
      workspace_id: workspaceId,
      email: validated.email,
      first_name: validated.first_name,
      last_name: '',
      status: 'subscribed',
      tags: [validated.tag],
      source: `Opt-in Form #${params.id}`,
      consent_at: new Date().toISOString(),
      consent_source: `Web Form #${params.id}`,
      consent_evidence: {
        verified: true,
        ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
        userAgent: req.headers.get('user-agent') || 'Browser',
        timestamp: new Date().toISOString(),
      },
      custom_fields: {},
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you for subscribing! Check your inbox for updates.',
      contact,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
