import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const DomainSchema = z.object({
  domain: z.string().min(3).regex(/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Invalid domain format'),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const domains = await db.getSenderDomains(session.workspaceId);
  return NextResponse.json({ success: true, domains });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = DomainSchema.parse(body);

    const domain = await db.addSenderDomain(session.workspaceId, validated.domain);
    return NextResponse.json({ success: true, domain }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
