// 1-Click Gmail Connect Engine via OAuth 2.0 for Bluewave
import crypto from 'crypto';
import { getGoogleOAuthClientId, getGoogleOAuthClientSecret } from './google-auth';

export const GMAIL_OAUTH_CLIENT_ID =
  process.env.GMAIL_OAUTH_CLIENT_ID ||
  '661241935318-p4g0dk17a7kal0gfnc7v35i5rl62e2li.apps.googleusercontent.com';

export const GMAIL_OAUTH_CLIENT_SECRET =
  process.env.GMAIL_OAUTH_CLIENT_SECRET ||
  process.env.GOOGLE_CLIENT_SECRET ||
  '';

export function getGmailOAuthClientId(): string {
  return process.env.GMAIL_OAUTH_CLIENT_ID || getGoogleOAuthClientId();
}

export function getGmailOAuthClientSecret(): string {
  return process.env.GMAIL_OAUTH_CLIENT_SECRET || getGoogleOAuthClientSecret();
}

/**
 * Builds the Google OAuth 2.0 URL requested specifically with Gmail Sending permissions.
 * Uses the pre-authorized redirect URI (/api/auth/google/callback) so Google never throws 400 redirect_uri_mismatch.
 */
export function buildGmailOAuthUrl(origin: string, state?: string, returnTo?: string): string {
  const clientId = getGmailOAuthClientId();
  const redirectUri = origin
    ? `${origin}/api/auth/google/callback`
    : `https://mailchamp-phi.vercel.app/api/auth/google/callback`;

  // Encode return destination into state
  const stateData = {
    nonce: state || crypto.randomBytes(16).toString('hex'),
    returnTo: returnTo || '/settings/email-provider',
    action: 'connect_gmail',
  };
  const oauthState = Buffer.from(JSON.stringify(stateData)).toString('base64url');

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile https://mail.google.com/ https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/spreadsheets',
    access_type: 'offline',
    prompt: 'consent select_account', // prompts user so Google returns a refresh_token
    state: oauthState,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchanges the Google authorization code for access and refresh tokens
 */
export async function exchangeGmailOAuthCode(code: string, origin: string) {
  const clientId = getGmailOAuthClientId();
  const clientSecret = getGmailOAuthClientSecret();
  const redirectUri = origin
    ? `${origin}/api/auth/google/callback`
    : `https://mailchamp-phi.vercel.app/api/auth/google/callback`;

  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gmail OAuth token exchange failed (${response.status}): ${errorText}`);
  }

  return response.json();
}

/**
 * Retrieves the Google user's profile details using the access token
 */
export async function fetchGmailUserProfile(accessToken: string) {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch Google profile: ${errorText}`);
  }

  return response.json();
}

/**
 * Refreshes an expired Gmail/Google OAuth access token using a refresh token
 */
export async function refreshGmailAccessToken(refreshToken: string): Promise<string | null> {
  if (!refreshToken) return null;
  try {
    const clientId = getGmailOAuthClientId();
    const clientSecret = getGmailOAuthClientSecret();
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    if (!res.ok) {
      console.warn('[GmailOAuth] Refresh token exchange returned status:', res.status);
      return null;
    }

    const data = await res.json();
    return data.access_token || null;
  } catch (err: any) {
    console.warn('[GmailOAuth] Failed to refresh Gmail access token:', err.message);
    return null;
  }
}

