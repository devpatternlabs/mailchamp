import { NextRequest, NextResponse } from 'next/server';
import {
  exchangeGmailOAuthCode,
  fetchGmailUserProfile,
  GMAIL_OAUTH_CLIENT_ID,
  GMAIL_OAUTH_CLIENT_SECRET,
} from '@/lib/gmail-oauth';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getSession } from '@/lib/auth';

/**
 * GET /api/integrations/gmail/callback
 * Handles OAuth callback when user authorizes Gmail Send permissions
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  const origin = url.origin;

  if (error) {
    console.error('Gmail OAuth error:', error);
    return NextResponse.redirect(
      `${origin}/settings/email-provider?error=${encodeURIComponent(`Gmail connection rejected by Google: ${error}`)}`
    );
  }

  if (!code) {
    return NextResponse.redirect(
      `${origin}/settings/email-provider?error=${encodeURIComponent('No authorization code received from Google.')}`
    );
  }

  try {
    const session = await getSession(req);
    const workspaceId = session.workspaceId || DEFAULT_WORKSPACE_ID;

    // 1. Exchange authorization code for tokens
    const tokens = await exchangeGmailOAuthCode(code, origin);

    // 2. Fetch user profile from Google
    const profile = await fetchGmailUserProfile(tokens.access_token);
    const email = profile.email || session.email;
    const name = profile.name || session.name || (email ? email.split('@')[0] : 'Bluewave User');

    // 3. Save or update email provider settings for this workspace
    await db.saveEmailProvider({
      workspace_id: workspaceId,
      provider_type: 'gmail',
      sender_name: name,
      sender_email: email,
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_secure: false,
      smtp_user: email,
      gmail_oauth_client_id: GMAIL_OAUTH_CLIENT_ID,
      gmail_oauth_client_secret: GMAIL_OAUTH_CLIENT_SECRET,
      gmail_oauth_refresh_token: tokens.refresh_token,
      gmail_oauth_access_token: tokens.access_token,
      is_active: true,
      last_test_status: 'success',
      tested_at: new Date().toISOString(),
    });

    // 4. Update workspace default sender
    const ws = await db.getWorkspace(workspaceId);
    if (ws) {
      await db.updateWorkspace(workspaceId, {
        default_from_name: name,
        default_from_email: email,
      });
    }

    // 5. Clean up oauth state cookie and redirect
    const response = NextResponse.redirect(
      `${origin}/settings/email-provider?gmail_connected=success&email=${encodeURIComponent(email)}`
    );
    response.cookies.delete('bluewave_gmail_oauth_state');

    return response;
  } catch (err: any) {
    console.error('Gmail OAuth Callback Failure:', err);
    return NextResponse.redirect(
      `${origin}/settings/email-provider?error=${encodeURIComponent(err.message || 'Failed to complete 1-Click Gmail Connect.')}`
    );
  }
}
