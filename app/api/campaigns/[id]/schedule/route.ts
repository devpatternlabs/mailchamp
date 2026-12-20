import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const ScheduleSchema = z.object({
  scheduled_at: z.string().refine((val) => !isNaN(Date.parse(val)) && Date.parse(val) > Date.now(), {
    message: 'Scheduled time must be a valid future timestamp.',
  }),
  timezone: z.string().default('UTC'),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = ScheduleSchema.parse(body);

    const campaign = await db.getCampaign(params.id, session.workspaceId);
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    // Deliverability check: ensure sender domain is verified before scheduling
    const senderDomain = campaign.from_email.split('@')[1]?.toLowerCase();
    const domains = await db.getSenderDomains(session.workspaceId);
    const domainRecord = domains.find((d) => d.domain.toLowerCase() === senderDomain);

    if (!domainRecord || domainRecord.verification_status !== 'verified') {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot schedule campaign: Sender domain "${senderDomain}" is unverified. Verify DNS settings first.`,
        },
        { status: 400 }
      );
    }

    const updated = await db.updateCampaign(params.id, session.workspaceId, {
      status: 'scheduled',
      scheduled_at: validated.scheduled_at,
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'campaign.scheduled',
      entity_type: 'campaign',
      entity_id: params.id,
      metadata: {
        scheduled_at: validated.scheduled_at,
        timezone: validated.timezone,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Campaign scheduled for ${validated.scheduled_at} (${validated.timezone})`,
      campaign: updated,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
