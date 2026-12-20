import { NextRequest, NextResponse } from 'next/server';
import { EmailService } from '@/lib/email-service';
import { DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req).catch(() => null);
    const body = await req.json();
    const userEmail = session?.email || body.fromEmail || '';
    const toEmail = body.toEmail || userEmail;
    const subject = body.subject || 'Bluewave Gmail Verification Test';
    const htmlBody =
      body.htmlBody ||
      '<p>This is a live test from Bluewave AI Email Outreach System verifying Gmail API integration.</p>';

    const res = await EmailService.send({
      workspaceId: session?.workspaceId || DEFAULT_WORKSPACE_ID,
      fromName: session?.name || 'Bluewave Test Runner',
      fromEmail: userEmail,
      toEmail,
      subject,
      htmlBody,
      unsubscribeUrl: 'https://bluewavw.vercel.app/unsubscribe/preview',
      isTest: false,
    });

    return NextResponse.json({
      success: res.success,
      messageId: res.messageId,
      provider: res.provider,
      error: res.error,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
