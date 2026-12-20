import { NextRequest, NextResponse } from 'next/server';
import { getSession, isPlatformAdmin, ADMIN_EMAIL } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);
    if (!session.email) {
      return NextResponse.json({
        success: false,
        user: null,
        workspace: null,
        isAdmin: false,
      });
    }

    const user = await db.getUserByEmail(session.email);
    const workspace = await db.getWorkspace(session.workspaceId);
    const isAdmin = isPlatformAdmin(session.email);

    return NextResponse.json({
      success: true,
      user: {
        id: session.userId,
        email: session.email,
        name: user?.full_name || session.email.split('@')[0],
        avatar: user?.avatar_url,
      },
      workspace: {
        id: workspace?.id || session.workspaceId,
        name: workspace?.name || (isAdmin ? 'Namma Web Master Studio' : `${session.email.split('@')[0]}'s Studio`),
        plan: workspace?.plan || (isAdmin ? 'enterprise' : 'free'),
      },
      isAdmin,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
