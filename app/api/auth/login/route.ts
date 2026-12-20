import { NextRequest, NextResponse } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import crypto from 'crypto';
import { z } from 'zod';

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, 'Password is required.'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = LoginSchema.parse(body);

    const cleanEmail = email.toLowerCase().trim();
    let user = await db.getUserByEmail(cleanEmail);

    // If account does not exist, automatically create account and workspace so any email opens immediately
    if (!user) {
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
      const passwordHash = `${salt}:${hash}`;

      const namePart = cleanEmail.split('@')[0];
      const fullName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

      user = await db.createUser({
        email: cleanEmail,
        password_hash: passwordHash,
        full_name: fullName,
        is_verified: true,
      });

      // Create dedicated isolated workspace
      const userWs = await db.createWorkspace({
        name: `${fullName}'s Studio`,
        slug: `ws-${user.id}`,
        postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
        default_from_name: fullName,
        default_from_email: cleanEmail,
        plan: 'studio',
        monthly_send_limit: 50000,
        monthly_sends_count: 0,
      });

      await db.addMember({
        workspace_id: userWs.id,
        user_id: user.id,
        user_email: user.email,
        role: 'owner',
        created_at: new Date().toISOString(),
      });

      const response = NextResponse.json({
        success: true,
        user: { id: user.id, email: user.email, full_name: user.full_name },
        workspace: userWs,
      });

      response.cookies.set(
        'bluewave_session',
        JSON.stringify({ userId: user.id, email: user.email, workspaceId: userWs.id }),
        {
          httpOnly: false,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
          maxAge: 60 * 60 * 24 * 7,
        }
      );

      return response;
    }

    // Verify password if hash exists
    if (user.password_hash) {
      const [salt, storedHash] = user.password_hash.split(':');
      if (salt && storedHash) {
        const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
        if (verifyHash !== storedHash) {
          return NextResponse.json(
            { success: false, error: 'Invalid password. Please check your credentials.' },
            { status: 401 }
          );
        }
      }
    } else {
      // User was registered via Google or seed without password hash; save password for future logins
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
      await db.updateUser(user.id, {
        password_hash: `${salt}:${hash}`,
      });
    }

    // Resolve workspace tenant cleanly
    const { isPlatformAdmin } = await import('@/lib/auth');
    const isAdmin = isPlatformAdmin(cleanEmail);

    const targetWsId = isAdmin ? 'ws-bluewave-default-001' : `ws-${user.id}`;
    let userWs = await db.getWorkspace(targetWsId);
    if (!userWs && !isAdmin) {
      userWs = await db.createWorkspace({
        id: targetWsId,
        name: `${user.full_name || 'My'} Workspace`,
        slug: `ws-${user.id}`,
        postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
        default_from_name: user.full_name || 'User',
        default_from_email: user.email,
        plan: 'studio',
        monthly_send_limit: 50000,
        monthly_sends_count: 0,
      });
      await db.addMember({
        workspace_id: userWs.id,
        user_id: user.id,
        user_email: user.email,
        role: 'owner',
        created_at: new Date().toISOString(),
      });
    } else if (!userWs && isAdmin) {
      userWs = (await db.getWorkspaces())[0];
    }

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, email: user.email, full_name: user.full_name },
      workspace: userWs,
    });

    // Set auth cookie
    response.cookies.set(
      'bluewave_session',
      JSON.stringify({ userId: user.id, email: user.email, workspaceId: userWs?.id || targetWsId }),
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
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
