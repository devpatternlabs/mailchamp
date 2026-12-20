import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const domain = await db.verifySenderDomain(session.workspaceId, params.id);

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'domain.verified',
      entity_type: 'sender_domain',
      entity_id: domain.id,
      metadata: { domain: domain.domain },
    });

    return NextResponse.json({
      success: true,
      message: `Sender domain ${domain.domain} DNS authentication verified (SPF, DKIM, DMARC active).`,
      domain,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
