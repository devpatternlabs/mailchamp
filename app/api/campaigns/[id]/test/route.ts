import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { EmailService } from '@/lib/email-service';
import { getGoogleTokensFromRequest } from '@/lib/google-auth';
import { z } from 'zod';

const TestSendSchema = z.object({
  targetEmail: z.string().email(),
  live: z.boolean().optional(),
  campaignData: z.any().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json();

    const parsed = TestSendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Please enter a valid recipient email address (e.g. yourname@example.com).',
        },
        { status: 400 }
      );
    }

    const targetEmail = parsed.data.targetEmail.trim().toLowerCase();
    const isLive = Boolean(parsed.data.live);

    let campaign = await db.getCampaign(params.id, session.workspaceId);
    if (!campaign && parsed.data.campaignData) {
      campaign = {
        id: params.id,
        workspace_id: session.workspaceId,
        name: parsed.data.campaignData.name || 'Campaign',
        subject: parsed.data.campaignData.subject || 'Bluewave Update',
        from_name: parsed.data.campaignData.from_name || 'Bluewave Team',
        from_email: parsed.data.campaignData.from_email || session.email || '',
        html_body: parsed.data.campaignData.html_body || '',
        text_body: parsed.data.campaignData.text_body || '',
      } as any;
    }
    if (!campaign) {
      return NextResponse.json({ success: false, error: 'Campaign not found' }, { status: 404 });
    }

    // Auto-record recipient contact in workspace if not present
    try {
      const contacts = await db.getContacts(session.workspaceId);
      if (!contacts.some((c) => c.email.toLowerCase() === targetEmail)) {
        await db.createContact({
          workspace_id: session.workspaceId,
          email: targetEmail,
          first_name: targetEmail.split('@')[0],
          last_name: '',
          status: 'subscribed',
          source: 'test_send',
          tags: ['test-recipient'],
          metadata: {},
        });
      }
    } catch {
      // Non-blocking
    }

    const subject = isLive ? campaign.subject : `[TEST] ${campaign.subject}`;
    const cookieTokens = getGoogleTokensFromRequest(req);

    const result = await EmailService.send({
      workspaceId: session.workspaceId,
      fromName: campaign.from_name,
      fromEmail: campaign.from_email || cookieTokens?.email || session.email,
      toEmail: targetEmail,
      subject,
      htmlBody: campaign.html_body,
      textBody: campaign.text_body,
      isTest: !isLive,
      googleAccessToken: cookieTokens?.access_token,
      googleRefreshToken: cookieTokens?.refresh_token,
      unsubscribeUrl: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/unsubscribe/preview-token`,
      recipientData: {
        first_name: targetEmail.split('@')[0],
        last_name: '',
      },
    });

    if (!result.success) {
      return NextResponse.json({ success: false, error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: isLive 
        ? `Live email successfully delivered to ${targetEmail} via Gmail!`
        : `Test email sent to ${targetEmail}`,
      messageId: result.messageId,
      provider: result.provider,
      isLive,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
