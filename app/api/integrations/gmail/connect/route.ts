import { NextRequest, NextResponse } from 'next/server';
import { buildGmailOAuthUrl } from '@/lib/gmail-oauth';
import crypto from 'crypto';

/**
 * GET /api/integrations/gmail/connect
 * Redirects user to Google OAuth 2.0 consent screen requesting Gmail sending access
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origin = url.origin;
  const returnTo = url.searchParams.get('returnTo') || '/settings/email-provider';

  const state = crypto.randomBytes(16).toString('hex');
  const authUrl = buildGmailOAuthUrl(origin, state, returnTo);

  const response = NextResponse.redirect(authUrl);
  response.cookies.set('bluewave_gmail_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });

  return response;
}
