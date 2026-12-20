import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const CampaignSchema = z.object({
  name: z.string().min(2),
  subject: z.string().min(2),
  preview_text: z.string().optional().default(''),
  from_name: z.string().default('Bluewave Team'),
  from_email: z.string().email(),
  segment_id: z.string().default('all'),
  segment_rules: z.record(z.any()).default({}),
  html_body: z.string().min(5),
  text_body: z.string().optional().default(''),
  status: z.enum(['draft', 'scheduled', 'sending', 'completed', 'paused', 'cancelled']).default('draft'),
  structure_json: z.any().optional(),
}).passthrough();

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const status = req.nextUrl.searchParams.get('status') || undefined;
  let campaigns = await db.getCampaigns(session.workspaceId, status);

  // For non-admin sessions, sanitize any admin email leaks
  if (!session.isAdmin && session.email) {
    campaigns = campaigns.map((c) => {
      if (
        c.from_email === 'explorewithharizz@gmail.com' ||
        c.from_email === 'nammaaweb.in@gmail.com'
      ) {
        return {
          ...c,
          from_email: session.email,
          from_name: c.from_name === 'Namma Web' ? session.email.split('@')[0] : c.from_name,
        };
      }
      return c;
    });
  }

  return NextResponse.json({ success: true, campaigns });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = CampaignSchema.parse(body);

    let fromEmail = validated.from_email;
    let fromName = validated.from_name;

    // Enforce that for non-admin users, default sender is their logged-in email
    if (!session.isAdmin && session.email) {
      if (
        !fromEmail ||
        fromEmail === 'explorewithharizz@gmail.com' ||
        fromEmail === 'nammaaweb.in@gmail.com'
      ) {
        fromEmail = session.email;
      }
      if (fromName === 'Namma Web') {
        fromName = session.email.split('@')[0];
      }
    }

    const campaign = await db.createCampaign({
      workspace_id: session.workspaceId,
      name: validated.name,
      subject: validated.subject,
      preview_text: validated.preview_text,
      from_name: fromName,
      from_email: fromEmail,
      segment_id: validated.segment_id,
      segment_rules: validated.segment_rules,
      html_body: validated.html_body,
      text_body: validated.text_body || validated.html_body.replace(/<[^>]*>/g, ''),
      structure_json: body.structure_json || null,
      status: validated.status,
    });

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'campaign.created',
      entity_type: 'campaign',
      entity_id: campaign.id,
      metadata: { name: campaign.name, subject: campaign.subject },
    });

    return NextResponse.json({ success: true, campaign }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
