import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { processIncomingReply, getMonitoredReplies } from '@/lib/inbox-monitor';

export async function GET() {
  const replies = getMonitoredReplies();
  return NextResponse.json({
    success: true,
    replies,
    total: replies.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();

    if (!body.fromEmail || !body.bodyText) {
      return NextResponse.json(
        { success: false, error: 'Both fromEmail and bodyText are required.' },
        { status: 400 }
      );
    }

    const result = await processIncomingReply(
      {
        fromEmail: body.fromEmail,
        fromName: body.fromName,
        subject: body.subject || 'Re: Outreach',
        bodyText: body.bodyText,
        spreadsheetId: body.spreadsheetId,
      },
      session.workspaceId
    );

    return NextResponse.json({
      success: true,
      result,
      message: `Reply from ${body.fromEmail} analyzed as [${result.classification}]. ${
        result.followUpsCancelled ? 'Subsequent follow-ups automatically cancelled.' : ''
      }`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
