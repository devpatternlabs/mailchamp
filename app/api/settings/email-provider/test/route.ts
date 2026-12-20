import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { EmailService } from '@/lib/email-service';

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const body = await req.json();

    const existing = await db.getEmailProvider(workspaceId);

    // Unmask if needed
    const configToTest = { ...body };
    if (configToTest.smtp_pass && configToTest.smtp_pass.includes('••••') && existing?.smtp_pass) {
      configToTest.smtp_pass = existing.smtp_pass;
    }
    if (configToTest.resend_api_key && configToTest.resend_api_key.includes('••••') && existing?.resend_api_key) {
      configToTest.resend_api_key = existing.resend_api_key;
    }
    if (configToTest.ses_secret_key && configToTest.ses_secret_key.includes('••••') && existing?.ses_secret_key) {
      configToTest.ses_secret_key = existing.ses_secret_key;
    }

    const result = await EmailService.testConnection(configToTest);

    return NextResponse.json({
      success: result.success,
      message: result.success ? 'Connection verified successfully!' : (result.error || 'Connection failed'),
      error: result.error,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
