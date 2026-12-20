import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';
import { z } from 'zod';

const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  full_name: z.string().min(2),
  workspace_name: z.string().min(2).default('My Studio Workspace'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = SignupSchema.parse(body);

    const existing = await db.getUserByEmail(validated.email);
    if (existing) {
      return NextResponse.json({ success: false, error: 'Email already registered.' }, { status: 400 });
    }

    // Hash password with salt
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(validated.password, salt, 1000, 64, 'sha512').toString('hex');
    const passwordHash = `${salt}:${hash}`;

    const verificationToken = crypto.randomBytes(24).toString('hex');

    const user = await db.createUser({
      email: validated.email.toLowerCase().trim(),
      password_hash: passwordHash,
      full_name: validated.full_name,
      is_verified: true, // Auto-verified in local/demo environment
    });

    // Create default workspace for user
    const slug = validated.workspace_name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const ws = await db.createWorkspace({
      name: validated.workspace_name,
      slug: `${slug}-${Date.now().toString().slice(-4)}`,
      postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
      default_from_name: validated.full_name,
      default_from_email: `hello@${slug}.mail`,
      plan: 'studio',
      monthly_send_limit: 50000,
      monthly_sends_count: 0,
    });

    // Add as workspace owner
    await db.addMember({
      workspace_id: ws.id,
      user_id: user.id,
      user_email: user.email,
      role: 'owner',
      created_at: new Date().toISOString(),
    });

    const response = NextResponse.json({
      success: true,
      message: 'Account created successfully.',
      user: { id: user.id, email: user.email, full_name: user.full_name },
      workspace: ws,
      redirectTo: '/dashboard',
    }, { status: 201 });

    response.cookies.set(
      'bluewave_session',
      JSON.stringify({ userId: user.id, email: user.email, workspaceId: ws.id }),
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
