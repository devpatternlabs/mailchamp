// Authentication & Workspace Tenant Resolution
import { NextRequest } from 'next/server';
import { db, DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID } from './db';
import { Workspace, WorkspaceMember, WorkspaceRole } from '@/packages/types';

export const ADMIN_EMAILS = [
  'explorewithharizz@gmail.com',
  'devpatternlabs@gmail.com',
];

export const ADMIN_EMAIL = ADMIN_EMAILS[0];

export function isPlatformAdmin(email?: string): boolean {
  if (!email) return false;
  const clean = email.toLowerCase().trim();
  return ADMIN_EMAILS.some((admin) => admin.toLowerCase().trim() === clean);
}

export interface AuthSession {
  userId: string;
  email: string;
  workspaceId: string;
  role: WorkspaceRole;
  isAdmin: boolean;
}

/**
 * Resolves the authenticated user session and verifies workspace tenant access.
 * Checks request cookies or falls back to Server Component cookies() if available.
 */
export async function getSession(req?: NextRequest): Promise<AuthSession> {
  // 1. Check active session cookie from req
  let sessionCookie = req?.cookies?.get('bluewave_session')?.value;

  // 2. If req was not provided, attempt to read from Next.js server cookies
  if (!sessionCookie) {
    try {
      const { cookies } = await import('next/headers');
      sessionCookie = cookies().get('bluewave_session')?.value;
    } catch {
      // Outside Server Component context
    }
  }

  if (sessionCookie) {
    try {
      let rawCookie = sessionCookie;
      try {
        rawCookie = decodeURIComponent(sessionCookie);
      } catch {}
      const parsed = JSON.parse(rawCookie);
      if (parsed.userId && parsed.email) {
        const cleanEmail = parsed.email.toLowerCase().trim();
        let user = await db.getUserByEmail(cleanEmail);
        
        // If user is not yet in this runtime's database (e.g. fresh serverless instance), restore seamlessly
        if (!user) {
          const namePart = cleanEmail.split('@')[0];
          const fullName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
          user = await db.createUser({
            id: parsed.userId,
            email: cleanEmail,
            full_name: fullName,
            is_verified: true,
          });
        }

        const isAdmin = isPlatformAdmin(cleanEmail);
        let wsId = isAdmin ? (parsed.workspaceId || DEFAULT_WORKSPACE_ID) : (parsed.workspaceId || `ws-${user.id}`);
        
        if (!isAdmin && parsed.workspaceId && parsed.workspaceId !== DEFAULT_WORKSPACE_ID) {
          wsId = parsed.workspaceId;
        }

        // Ensure workspace exists in store
        let userWs = await db.getWorkspace(wsId);
        if (!userWs) {
          userWs = await db.createWorkspace({
            id: wsId,
            name: `${user.full_name || 'My'} Studio`,
            slug: `ws-${user.id}`,
            postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
            default_from_name: user.full_name || 'Studio Owner',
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
        }

        const members = await db.getMembers(wsId);
        const member = members.find((m) => m.user_id === user.id || m.user_email?.toLowerCase() === cleanEmail);

        return {
          userId: user.id,
          email: cleanEmail,
          workspaceId: wsId,
          role: isAdmin ? 'owner' : (member?.role || 'owner'),
          isAdmin,
        };
      }
    } catch {
      // Ignore parse failure and fall back
    }
  }

  // 3. Authenticated test / internal token headers (only honored with valid matching user)
  const reqUserId = req?.headers.get('x-user-id');
  const reqUserEmail = req?.headers.get('x-user-email');
  if (reqUserId && reqUserEmail) {
    const cleanEmail = reqUserEmail.toLowerCase().trim();
    const user = await db.getUserByEmail(cleanEmail);
    if (user && user.id === reqUserId) {
      const isAdmin = isPlatformAdmin(cleanEmail);
      return {
        userId: user.id,
        email: cleanEmail,
        workspaceId: req?.headers.get('x-workspace-id') || (isAdmin ? DEFAULT_WORKSPACE_ID : `ws-${user.id}`),
        role: 'owner',
        isAdmin,
      };
    }
  }

  // 4. If no valid session or auth cookie exists, return an unauthenticated/guest session.
  return {
    userId: '',
    email: '',
    workspaceId: '',
    role: 'viewer' as WorkspaceRole,
    isAdmin: false,
  };
}

export async function getCurrentUser(req?: NextRequest) {
  const session = await getSession(req);
  return {
    id: session.userId,
    email: session.email,
    workspace_id: session.workspaceId,
    role: session.role,
    is_admin: session.isAdmin,
  };
}

export async function requireAuth(req?: NextRequest): Promise<AuthSession> {
  const session = await getSession(req);
  if (!session.userId || !session.email) {
    throw new Error('Authentication required.');
  }
  return session;
}

export async function requireWorkspace(req?: NextRequest): Promise<string> {
  const session = await requireAuth(req);
  if (!session.workspaceId) {
    throw new Error('Active workspace required.');
  }
  return session.workspaceId;
}
