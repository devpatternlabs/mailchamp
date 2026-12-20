import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';
import { z } from 'zod';

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email) return NextResponse.json({ success: false, error: 'Email required' }, { status: 400 });

    const user = await db.getUserByEmail(email);
    // Always return success to prevent email enumeration
    const resetToken = crypto.randomBytes(24).toString('hex');

    return NextResponse.json({
      success: true,
      message: 'If an account matches that email, a password reset link has been dispatched.',
      token: resetToken, // Provided in development response for easy testing
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
