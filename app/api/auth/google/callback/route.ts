import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import {
  exchangeGoogleOAuthCode,
  fetchGoogleUserProfile,
  handleGoogleLoginOrSignup,
  getGoogleOAuthClientId,
  getGoogleOAuthClientSecret,
  savePersistedGoogleTokens,
} from '@/lib/google-auth';

/**
 * GET /api/auth/google/callback
 * Handles Google OAuth redirect with authorization code
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');
  const origin = url.origin;

  if (error) {
    console.error('Google OAuth error param:', error);
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(`Google sign-in error: ${error}`)}`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('Missing authorization code from Google.')}`);
  }

  try {
    // 1. Exchange code for access & id tokens
    const tokens = await exchangeGoogleOAuthCode(code, origin);

    // 2. Fetch user profile from Google UserInfo endpoint
    const profile = await fetchGoogleUserProfile(tokens.access_token);

    if (!profile.email) {
      throw new Error('Google account did not return an email address.');
    }

    // 3. Find or register user & ensure workspace access
    const { user, workspace } = await handleGoogleLoginOrSignup(profile);

    // 3b. Always persist Google tokens to disk and database providers
    const expiresAt = Date.now() + (tokens.expires_in || 3600) * 1000;
    savePersistedGoogleTokens({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: expiresAt,
      email: profile.email,
      scope: tokens.scope,
      workspace_id: workspace.id,
    }, workspace.id);

    if (tokens.scope && (tokens.scope.includes('gmail') || tokens.scope.includes('mail.google.com') || tokens.scope.includes('spreadsheets'))) {
      const providerData = {
        workspace_id: workspace.id,
        provider_type: 'gmail' as const,
        sender_name: profile.name || user.full_name,
        sender_email: profile.email,
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_secure: false,
        smtp_user: profile.email,
        gmail_oauth_client_id: getGoogleOAuthClientId(),
        gmail_oauth_client_secret: getGoogleOAuthClientSecret(),
        gmail_oauth_refresh_token: tokens.refresh_token,
        gmail_oauth_access_token: tokens.access_token,
        is_active: true,
        last_test_status: 'success' as const,
        tested_at: new Date().toISOString(),
      };

      await db.saveEmailProvider(providerData);

      await db.updateWorkspace(workspace.id, {
        default_from_name: profile.name || user.full_name,
        default_from_email: profile.email,
      });

      try {
        const { outreachStore } = await import('@/lib/outreach/store');
        const connData = {
          google_account_email: profile.email,
          encrypted_refresh_token: tokens.refresh_token || '',
          scopes: tokens.scope ? tokens.scope.split(' ') : [],
          connection_status: 'connected' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        outreachStore.upsertGoogleConnection({
          id: `conn-${workspace.id}`,
          workspace_id: workspace.id,
          ...connData,
        });
      } catch (_) {}
    }

    // 4. Construct redirect response directly to dashboard
    let destination = `${origin}/dashboard?auth=google_success&email=${encodeURIComponent(profile.email)}`;

    if (state) {
      try {
        const decoded = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
        const returnPath = decoded.returnTo || '/dashboard';
        const sep = returnPath.includes('?') ? '&' : '?';
        destination = `${origin}${returnPath}${sep}auth=google_success&gmail_connected=success&email=${encodeURIComponent(profile.email)}`;
      } catch (e) {
        // Use default destination
      }
    }

    const response = NextResponse.redirect(destination);

    // 4b. Set persistent Google tokens cookie so all serverless routes have OAuth access
    response.cookies.set(
      'bluewave_google_tokens',
      JSON.stringify({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
        email: profile.email,
      }),
      {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      }
    );

    // 5. Set session cookie
    response.cookies.set(
      'bluewave_session',
      JSON.stringify({
        userId: user.id,
        email: user.email,
        workspaceId: workspace.id,
      }),
      {
        httpOnly: false,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      }
    );

    // Clear state cookie
    response.cookies.delete('bluewave_oauth_state');

    return response;
  } catch (err: any) {
    console.error('Google OAuth callback failed:', err);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(err.message || 'Failed to complete Google authentication.')}`
    );
  }
}
