import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const UpdateCampaignSchema = z.object({
  name: z.string().optional(),
  subject: z.string().optional(),
  preview_text: z.string().optional(),
  from_name: z.string().optional(),
  from_email: z.string().email().optional(),
  segment_id: z.string().optional(),
  segment_rules: z.record(z.any()).optional(),
  html_body: z.string().optional(),
  text_body: z.string().optional(),
  structure_json: z.any().optional(),
  template_id: z.string().optional(),
  status: z.enum(['draft', 'scheduled', 'sending', 'completed', 'paused', 'cancelled']).optional(),
  scheduled_at: z.string().optional(),
}).passthrough();

export async function GET(req: NextRequest, { params }: { params?: { id?: string } }) {
  const session = await getSession(req);
  const campaignId = params?.id || '';
  if (!campaignId) {
    return NextResponse.json({ success: false, error: 'Campaign ID missing' }, { status: 400 });
  }
  const campaign = await db.getCampaign(campaignId, session.workspaceId);
  if (!campaign) {
    return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
  }

  const campaignCopy = JSON.parse(JSON.stringify(campaign));
  if (!session.isAdmin && session.email) {
    if (
      campaignCopy.from_email === 'explorewithharizz@gmail.com' ||
      campaignCopy.from_email === 'nammaaweb.in@gmail.com'
    ) {
      campaignCopy.from_email = session.email;
    }
    if (campaignCopy.from_name === 'Namma Web') {
      campaignCopy.from_name = session.email.split('@')[0];
    }
  }

  const recipients = await db.getRecipients(campaignId, session.workspaceId);
  const events = await db.getEventsForCampaign(campaignId, session.workspaceId);

  return NextResponse.json({
    success: true,
    campaign: campaignCopy,
    recipientsCount: recipients.length,
    eventsCount: events.length,
  });
}

export async function PATCH(req: NextRequest, { params }: { params?: { id?: string } }) {
  try {
    const session = await getSession(req);
    const campaignId = params?.id || '';
    if (!campaignId) {
      return NextResponse.json({ success: false, error: 'Campaign ID missing' }, { status: 400 });
    }
    const body = await req.json();
    const validated = UpdateCampaignSchema.parse(body);

    if (!session.isAdmin && session.email) {
      if (
        validated.from_email === 'explorewithharizz@gmail.com' ||
        validated.from_email === 'nammaaweb.in@gmail.com'
      ) {
        validated.from_email = session.email;
      }
      if (validated.from_name === 'Namma Web') {
        validated.from_name = session.email.split('@')[0];
      }
    }

    const updated = await db.updateCampaign(campaignId, session.workspaceId, validated);
    return NextResponse.json({ success: true, campaign: updated });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params?: { id?: string } }) {
  const session = await getSession(req);
  const campaignId = params?.id || '';
  if (!campaignId) {
    return NextResponse.json({ success: false, error: 'Campaign ID missing' }, { status: 400 });
  }
  await db.deleteCampaign(campaignId, session.workspaceId);
  return NextResponse.json({ success: true, message: 'Campaign deleted' });
}
