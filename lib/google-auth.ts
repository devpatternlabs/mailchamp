// Google Authentication & OAuth 2.0 Engine for Bluewave
import { db, DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID } from './db';
import { isPlatformAdmin } from './auth';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const IS_VERCEL_ENV = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_VERCEL_ENV ? path.join('/tmp', '.data') : path.join(process.cwd(), '.data');
const GOOGLE_TOKENS_FILE = path.join(DATA_DIR, 'google_tokens.json');

export interface GoogleUserProfile {
  sub?: string;
  id?: string;
  email: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  email_verified?: boolean;
}

const DEFAULT_GOOGLE_CLIENT_ID = '661241935318-p4g0dk17a7kal0gfnc7v35i5rl62e2li.apps.googleusercontent.com';
const DEFAULT_GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

export function savePersistedGoogleTokens(
  tokens: {
    access_token: string;
    refresh_token?: string;
    expires_at?: number;
    email?: string;
    scope?: string;
    workspace_id?: string;
  },
  workspaceId?: string
) {
  const wsKey = workspaceId || tokens.workspace_id || 'default';
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    let store: Record<string, any> = {};
    if (fs.existsSync(GOOGLE_TOKENS_FILE)) {
      try {
        const raw = fs.readFileSync(GOOGLE_TOKENS_FILE, 'utf-8');
        store = JSON.parse(raw);
        if (store.access_token && !store[wsKey]) {
          const old = { ...store };
          store = { default: old };
        }
      } catch (_) {}
    }
    const existing = store[wsKey] || {};
    store[wsKey] = {
      ...existing,
      ...tokens,
      refresh_token: tokens.refresh_token || existing.refresh_token,
      workspace_id: wsKey,
      updated_at: Date.now(),
    };
    fs.writeFileSync(GOOGLE_TOKENS_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err: any) {
    console.warn('[GoogleAuth] Failed to write persisted google tokens:', err.message);
  }
}

export function getPersistedGoogleTokens(workspaceId?: string): {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  email?: string;
  scope?: string;
} | null {
  const wsKey = workspaceId || 'default';
  try {
    if (fs.existsSync(GOOGLE_TOKENS_FILE)) {
      const data = JSON.parse(fs.readFileSync(GOOGLE_TOKENS_FILE, 'utf-8'));
      if (data[wsKey]) return data[wsKey];
      if (data.access_token && wsKey === 'default') return data;
      return null;
    }
  } catch (_) {}
  return null;
}

export function getGoogleTokensFromRequest(req?: { cookies?: { get: (name: string) => { value?: string } | undefined } }): {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  email?: string;
} | null {
  try {
    const raw = req?.cookies?.get('bluewave_google_tokens')?.value;
    if (!raw) return null;
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch {}
    const parsed = JSON.parse(decoded);
    if (parsed && (parsed.access_token || parsed.refresh_token)) {
      return parsed;
    }
  } catch {}
  return null;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    (process.env.GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID) &&
    (process.env.GOOGLE_CLIENT_SECRET || DEFAULT_GOOGLE_CLIENT_SECRET)
  );
}

export function getGoogleOAuthClientId(): string {
  return process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_CLIENT_ID;
}

export function getGoogleOAuthClientSecret(): string {
  return process.env.GOOGLE_CLIENT_SECRET || DEFAULT_GOOGLE_CLIENT_SECRET;
}

/**
 * Builds the Google OAuth 2.0 authorization URL
 * Requests unified one-time permissions across all Google Sheets, Google Drive, and Gmail
 */
export function buildGoogleAuthUrl(origin: string, state?: string, prompt?: string): string {
  const clientId = getGoogleOAuthClientId();
  // Ensure redirect URI matches the active domain configured in Google Cloud Console
  const redirectUri = origin
    ? `${origin}/api/auth/google/callback`
    : `https://mailchamp-phi.vercel.app/api/auth/google/callback`;
  const oauthState = state || crypto.randomBytes(16).toString('hex');

  const scopes = [
    'openid',
    'email',
    'profile',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.compose',
    'https://www.googleapis.com/auth/spreadsheets',
  ].join(' ');

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: scopes,
    access_type: 'offline',
    prompt: prompt ? (prompt.includes('consent') ? prompt : `${prompt} consent`) : 'consent select_account',
    state: oauthState,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchanges Google OAuth code for tokens
 */
export async function exchangeGoogleOAuthCode(code: string, origin: string): Promise<any> {
  const clientId = getGoogleOAuthClientId();
  const clientSecret = getGoogleOAuthClientSecret();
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
    throw new Error(`Google token exchange failed (${response.status}): ${errorText}`);
  }

  return response.json();
}

/**
 * Refreshes an expired Google OAuth access token using a refresh token
 */
export async function refreshGoogleAccessToken(refreshToken: string): Promise<string | null> {
  if (!refreshToken) return null;
  try {
    const clientId = getGoogleOAuthClientId();
    const clientSecret = getGoogleOAuthClientSecret();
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
      console.warn('[GoogleAuth] Refresh token exchange returned status:', res.status);
      return null;
    }

    const data = await res.json();
    if (data.access_token) {
      const expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
      savePersistedGoogleTokens({
        access_token: data.access_token,
        refresh_token: refreshToken,
        expires_at: expiresAt,
      });

      // Update in db
      try {
        const { db, DEFAULT_WORKSPACE_ID } = await import('./db');
        const allProviders = await db.getEmailProviders();
        for (const prov of allProviders) {
          if (prov.gmail_oauth_refresh_token === refreshToken || prov.gmail_oauth_access_token) {
            await db.saveEmailProvider({
              ...prov,
              gmail_oauth_access_token: data.access_token,
              gmail_oauth_refresh_token: refreshToken,
              tested_at: new Date().toISOString(),
            });
          }
        }
      } catch (_) {}

      return data.access_token;
    }
    return null;
  } catch (err: any) {
    console.warn('[GoogleAuth] Failed to refresh Google access token:', err.message);
    return null;
  }
}

/**
 * Fetches Google User Profile using an Access Token
 */
export async function fetchGoogleUserProfile(accessToken: string): Promise<GoogleUserProfile> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch Google user profile: ${errorText}`);
  }

  return response.json();
}

/**
 * Verifies a Google ID Token (e.g. from Google One-Tap or Google Identity Services)
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleUserProfile | null> {
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!response.ok) return null;
    const data = await response.json();
    return {
      sub: data.sub,
      email: data.email,
      name: data.name,
      picture: data.picture,
      email_verified: data.email_verified === 'true' || data.email_verified === true,
    };
  } catch (err) {
    console.error('Error verifying Google ID token:', err);
    return null;
  }
}

/**
 * Finds or registers a user logging in via Google and ensures workspace membership
 */
export async function handleGoogleLoginOrSignup(profile: GoogleUserProfile) {
  const email = profile.email.toLowerCase().trim();
  const fullName = profile.name || profile.given_name || email.split('@')[0];
  const isAdmin = isPlatformAdmin(email);

  // 1. Look up existing user
  let user = await db.getUserByEmail(email);

  if (!user) {
    // 2. Create new verified user
    user = await db.createUser({
      email,
      full_name: fullName,
      is_verified: true,
      avatar_url: profile.picture,
    });
  }

  // 3. Find or create separate workspace for this user
  const allWorkspaces = await db.getWorkspaces();
  let userWorkspace: any = null;

  if (isAdmin) {
    // Admin gets the master platform workspace
    userWorkspace = allWorkspaces.find((w) => w.id === DEFAULT_WORKSPACE_ID) || allWorkspaces[0];
    if (userWorkspace) {
      await db.updateWorkspace(userWorkspace.id, {
        name: `${fullName}'s Admin Studio`,
        default_from_name: fullName,
        default_from_email: email,
      });
    }
  } else {
    // Non-admin user: find their personal separate workspace (do NOT give them DEFAULT_WORKSPACE_ID)
    userWorkspace = allWorkspaces.find(
      (w) => w.id !== DEFAULT_WORKSPACE_ID && w.default_from_email?.toLowerCase() === email
    );

    if (!userWorkspace) {
      // Check memberships
      for (const ws of allWorkspaces) {
        if (ws.id === DEFAULT_WORKSPACE_ID) continue;
        const members = await db.getMembers(ws.id);
        if (members.some((m) => m.user_email?.toLowerCase() === email || m.user_id === user!.id)) {
          userWorkspace = ws;
          break;
        }
      }
    }

    if (!userWorkspace) {
      // Create a brand new, isolated separate workspace for this user
      const slug = fullName.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'studio';
      userWorkspace = await db.createWorkspace({
        name: `${fullName}'s Studio`,
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
        default_from_name: fullName,
        default_from_email: email,
        plan: 'free',
        monthly_send_limit: 1000,
        monthly_sends_count: 0,
      });

      // Add a starter contact for this user's private workspace
      await db.createContact({
        workspace_id: userWorkspace.id,
        email: email,
        first_name: fullName.split(' ')[0],
        last_name: fullName.split(' ')[1] || '',
        status: 'subscribed',
        source: 'google_oauth_signup',
        tags: ['founder', 'workspace-owner'],
        metadata: {},
      });
    }
  }

  // 4. Ensure workspace membership
  const members = await db.getMembers(userWorkspace.id);
  const isMember = members.some((m) => m.user_id === user!.id || m.user_email?.toLowerCase() === email);

  if (!isMember) {
    await db.addMember({
      workspace_id: userWorkspace.id,
      user_id: user.id,
      user_email: user.email,
      role: 'owner',
      created_at: new Date().toISOString(),
    });
  }

  return {
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      avatar_url: profile.picture,
      is_verified: true,
      is_admin: isAdmin,
    },
    workspace: userWorkspace,
  };
}

/**
 * Automatically resolves an active Google OAuth access token from cookies,
 * database workspace records, or by refreshing stored refresh tokens.
 * Grants unified one-time authorized access across ALL Google Sheets.
 */
export async function getActiveGoogleAccessToken(
  explicitToken?: string,
  workspaceId?: string,
  refreshToken?: string
): Promise<string | null> {
  if (refreshToken && typeof refreshToken === 'string' && refreshToken.trim().length > 10 && refreshToken !== 'valid_oauth_token') {
    const refreshed = await refreshGoogleAccessToken(refreshToken.trim());
    if (refreshed) return refreshed;
  }

  if (explicitToken && typeof explicitToken === 'string' && explicitToken.trim().length > 10) {
    return explicitToken.trim();
  }

  // 1. Check cookies() if available in server context
  try {
    const { cookies } = await import('next/headers');
    const cookieVal = cookies().get('bluewave_google_tokens')?.value;
    if (cookieVal) {
      const parsed = JSON.parse(cookieVal);
      if (parsed.refresh_token) {
        // Prioritize refreshing to ensure token is valid and unexpired
        if (!parsed.access_token || !parsed.expires_at || Date.now() >= parsed.expires_at - 60000) {
          const refreshed = await refreshGoogleAccessToken(parsed.refresh_token);
          if (refreshed) return refreshed;
        } else {
          return parsed.access_token;
        }
      } else if (parsed.access_token && parsed.expires_at && Date.now() < parsed.expires_at - 60000) {
        return parsed.access_token;
      }
    }
  } catch (_) {
    // Outside server request context
  }

  // 1b. Check persisted file tokens for THIS workspace
  try {
    const fileTokens = getPersistedGoogleTokens(workspaceId);
    if (fileTokens?.refresh_token) {
      if (!fileTokens.access_token || !fileTokens.expires_at || Date.now() >= fileTokens.expires_at - 60000) {
        const refreshed = await refreshGoogleAccessToken(fileTokens.refresh_token);
        if (refreshed) {
          savePersistedGoogleTokens({
            access_token: refreshed,
            refresh_token: fileTokens.refresh_token,
            expires_at: Date.now() + 3500 * 1000,
            email: fileTokens.email,
            workspace_id: workspaceId,
          }, workspaceId);
          return refreshed;
        }
      } else {
        return fileTokens.access_token;
      }
    } else if (fileTokens?.access_token && fileTokens.expires_at && Date.now() < fileTokens.expires_at - 60000) {
      return fileTokens.access_token;
    }
  } catch (_) {}

  // 2. Check database email provider for THIS workspace
  try {
    const { db } = await import('./db');
    if (workspaceId) {
      const provider = await db.getEmailProvider(workspaceId);
      if (provider?.gmail_oauth_refresh_token && provider.gmail_oauth_refresh_token !== 'valid_oauth_token') {
        const refreshed = await refreshGoogleAccessToken(provider.gmail_oauth_refresh_token);
        if (refreshed) {
          await db.saveEmailProvider({
            ...provider,
            gmail_oauth_access_token: refreshed,
            updated_at: new Date().toISOString(),
          });
          return refreshed;
        }
      } else if (provider?.gmail_oauth_access_token) {
        return provider.gmail_oauth_access_token;
      }
    }
  } catch (_) {}

  // 3. Check outreachStore google connection for THIS workspace
  try {
    const { outreachStore } = await import('./outreach/store');
    if (workspaceId) {
      const conn = outreachStore.getGoogleConnection(workspaceId);
      if (conn?.encrypted_refresh_token && conn.encrypted_refresh_token !== 'valid_oauth_token') {
        const refreshed = await refreshGoogleAccessToken(conn.encrypted_refresh_token);
        if (refreshed) {
          return refreshed;
        }
      }
    }
  } catch (_) {}

  return null;
}
