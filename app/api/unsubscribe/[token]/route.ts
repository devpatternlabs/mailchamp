import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const match = await db.getRecipientByToken(params.token);
  if (!match) {
    return NextResponse.json({ success: false, error: 'Invalid or expired unsubscribe link.' }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    email: match.contact.email,
    workspaceName: match.workspace.name,
    campaignName: match.campaign.name,
  });
}

export async function POST(req: NextRequest, { params }: { params: { token: string } }) {
  const match = await db.getRecipientByToken(params.token);
  if (!match) {
    return NextResponse.json({ success: false, error: 'Invalid or expired unsubscribe link.' }, { status: 404 });
  }

  const { contact, workspace, recipient } = match;

  // Unsubscribe and suppress
  await db.unsubscribeContact(contact.email, workspace.id, `Unsubscribed via link token: ${params.token}`);

  // Record recipient event
  await db.recordSendingEvent({
    workspace_id: workspace.id,
    recipient_id: recipient.id,
    provider_event_id: `evt-unsub-${recipient.id}`,
    event_type: 'unsubscribed',
    payload: { source: '1-click-unsubscribe' },
  });

  return NextResponse.json({
    success: true,
    message: `You have been successfully removed from ${workspace.name}'s mailing list.`,
    email: contact.email,
  });
}
