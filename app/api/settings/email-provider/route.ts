import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getSession, getCurrentUser, isPlatformAdmin } from '@/lib/auth';
import { getGoogleTokensFromRequest, getGoogleOAuthClientId, getGoogleOAuthClientSecret } from '@/lib/google-auth';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || session.workspaceId || user?.workspace_id || DEFAULT_WORKSPACE_ID;

    let config = await db.getEmailProvider(workspaceId);
    const cookieTokens = getGoogleTokensFromRequest(req);

    // Hydrate provider from browser's bluewave_google_tokens cookie on serverless instances
    if ((!config || (!config.gmail_oauth_refresh_token && !config.gmail_oauth_access_token && !config.smtp_pass)) && cookieTokens && (cookieTokens.access_token || cookieTokens.refresh_token)) {
      const tokenEmail = cookieTokens.email || session.email || user?.email || '';
      config = await db.saveEmailProvider({
        workspace_id: workspaceId,
        provider_type: 'gmail',
        sender_name: user?.full_name || (tokenEmail ? tokenEmail.split('@')[0] : 'Bluewave User'),
        sender_email: tokenEmail,
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_secure: false,
        smtp_user: tokenEmail,
        gmail_oauth_client_id: getGoogleOAuthClientId(),
        gmail_oauth_client_secret: getGoogleOAuthClientSecret(),
        gmail_oauth_refresh_token: cookieTokens.refresh_token,
        gmail_oauth_access_token: cookieTokens.access_token,
        is_active: true,
        last_test_status: 'success',
        tested_at: new Date().toISOString(),
      });
    }

    const ws = await db.getWorkspace(workspaceId);
    const isOwnerAdmin = session.isAdmin;
    
    let safeConfig: any;

    if (config) {
      safeConfig = {
        ...config,
        is_connected: Boolean(config.gmail_oauth_refresh_token || config.gmail_oauth_access_token || config.smtp_pass),
        is_oauth: Boolean(config.gmail_oauth_refresh_token || config.gmail_oauth_access_token),
        smtp_pass: config.smtp_pass ? '••••••••••••' : undefined,
        resend_api_key: config.resend_api_key ? `${config.resend_api_key.slice(0, 6)}••••••••` : undefined,
        ses_secret_key: config.ses_secret_key ? '••••••••••••' : undefined,
      };

      // If user is not platform admin, their default sender email MUST be their logged-in email
      if (!session.isAdmin && session.email) {
        safeConfig.sender_email = session.email;
        safeConfig.smtp_user = session.email;
        safeConfig.sender_name = user?.full_name || session.email.split('@')[0] || safeConfig.sender_name;
      }
    } else {
      const defaultEmail = (!session.isAdmin && session.email)
        ? session.email
        : (ws?.default_from_email || user.email || 'creator@bluewave.mail');
      const defaultName = (!session.isAdmin && session.email)
        ? (user?.full_name || session.email.split('@')[0])
        : (ws?.default_from_name || user.email?.split('@')[0] || 'Creator');

      safeConfig = {
        workspace_id: workspaceId,
        provider_type: 'gmail',
        is_active: isOwnerAdmin,
        is_connected: isOwnerAdmin,
        is_oauth: false,
        sender_name: defaultName,
        sender_email: defaultEmail,
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_user: defaultEmail,
        smtp_pass: isOwnerAdmin ? '••••••••••••' : undefined,
      };
    }

    return NextResponse.json({ success: true, data: safeConfig });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const workspaceId = req.headers.get('x-workspace-id') || user?.workspace_id || DEFAULT_WORKSPACE_ID;
    const body = await req.json();

    const existing = await db.getEmailProvider(workspaceId);

    // If masked value sent back, preserve original secret
    if (body.smtp_pass && body.smtp_pass.includes('••••') && existing?.smtp_pass) {
      body.smtp_pass = existing.smtp_pass;
    }
    if (body.resend_api_key && body.resend_api_key.includes('••••') && existing?.resend_api_key) {
      body.resend_api_key = existing.resend_api_key;
    }
    if (body.ses_secret_key && body.ses_secret_key.includes('••••') && existing?.ses_secret_key) {
      body.ses_secret_key = existing.ses_secret_key;
    }

    // Preserve existing OAuth tokens if not provided in update
    if (!body.gmail_oauth_refresh_token && existing?.gmail_oauth_refresh_token) {
      body.gmail_oauth_refresh_token = existing.gmail_oauth_refresh_token;
      body.gmail_oauth_access_token = existing.gmail_oauth_access_token;
      body.gmail_oauth_client_id = existing.gmail_oauth_client_id;
      body.gmail_oauth_client_secret = existing.gmail_oauth_client_secret;
    }

    const saved = await db.saveEmailProvider({
      ...body,
      workspace_id: workspaceId,
      is_active: true,
    });

    // Also update workspace default sender
    if (body.sender_email) {
      await db.updateWorkspace(workspaceId, {
        default_from_name: body.sender_name,
        default_from_email: body.sender_email,
      });
    }

    const res = NextResponse.json({ success: true, data: saved });

    // Set persistent bluewave_app_password cookie so all serverless lambdas have instant access
    if (body.smtp_pass && body.sender_email && body.smtp_pass.length >= 8 && !body.smtp_pass.includes('••••')) {
      const payload = {
        email: body.sender_email,
        pass: body.smtp_pass,
        name: body.sender_name || 'Bluewave Outreach',
      };
      res.cookies.set('bluewave_app_password', encodeURIComponent(JSON.stringify(payload)), {
        path: '/',
        maxAge: 31536000,
        sameSite: 'lax',
      });
    }

    return res;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
