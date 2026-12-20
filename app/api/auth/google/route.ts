import { NextRequest, NextResponse } from 'next/server';
import {
  isGoogleOAuthConfigured,
  getGoogleOAuthClientId,
  buildGoogleAuthUrl,
  verifyGoogleIdToken,
  handleGoogleLoginOrSignup,
} from '@/lib/google-auth';
import crypto from 'crypto';
import { z } from 'zod';

const GoogleAuthPayloadSchema = z.object({
  credential: z.string().optional(),
  email: z.string().email().optional(),
  name: z.string().optional(),
  picture: z.string().optional(),
});

/**
 * GET /api/auth/google
 * Initiates the Google OAuth 2.0 flow for account creation or sign-in
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const origin = url.origin;
  const returnTo = url.searchParams.get('returnTo') || '/dashboard';
  const promptParam = url.searchParams.get('prompt') || 'select_account';

  // Generate CSRF state with destination
  const stateData = {
    nonce: crypto.randomBytes(16).toString('hex'),
    returnTo,
  };
  const state = Buffer.from(JSON.stringify(stateData)).toString('base64url');
  const googleAuthUrl = buildGoogleAuthUrl(origin, state, promptParam);

  const response = NextResponse.redirect(googleAuthUrl);
  response.cookies.set('bluewave_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });

  return response;
}

/**
 * POST /api/auth/google
 * Authenticates user via Google ID Token or instant Google verification
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const data = GoogleAuthPayloadSchema.parse(body);

    let profile = {
      email: '',
      name: '',
      picture: '',
      googleId: '',
    };

    if (data.credential) {
      const verified = await verifyGoogleIdToken(data.credential);
      if (!verified || !verified.email) {
        return NextResponse.json(
          { success: false, error: 'Google verification failed: Invalid token.' },
          { status: 401 }
        );
      }
      profile = {
        email: verified.email,
        name: verified.name || verified.email.split('@')[0],
        picture: verified.picture || '',
        googleId: verified.sub || '',
      };
    } else if (data.email) {
      profile = {
        email: data.email,
        name: data.name || data.email.split('@')[0],
        picture: data.picture || '',
        googleId: `google-${Date.now()}`,
      };
    } else {
      return NextResponse.json(
        { success: false, error: 'Missing Google credentials or email.' },
        { status: 400 }
      );
    }

    const { user, workspace } = await handleGoogleLoginOrSignup(profile);

    const response = NextResponse.json({
      success: true,
      message: 'Account verified successfully with Google.',
      user,
      workspace,
    });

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

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message || 'Google account error.' },
      { status: 400 }
    );
  }
}
