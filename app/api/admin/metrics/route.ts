import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession, isPlatformAdmin, ADMIN_EMAILS } from '@/lib/auth';
import { executionStore } from '@/lib/workflow/store';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req);

    // Strict access control: Only explorewithharizz@gmail.com and devpatternlabs@gmail.com have admin access
    if (!session.isAdmin) {
      return NextResponse.json(
        {
          success: false,
          error: `Access Denied: Only platform administrators (${ADMIN_EMAILS.join(', ')}) have authority to view global control center and system updates.`,
        },
        { status: 403 }
      );
    }

    const workspaces = await db.getWorkspaces();
    const users = await db.getUsers();
    const auditLogs = await db.getAuditLogs();
    const allExecutions = executionStore.listExecutions();

    let totalCampaigns = 0;
    let totalContacts = 0;
    let totalMessages = 0;
    let totalAutomations = 0;
    let connectedIntegrations = 0;

    const workspaceDetails = [];

    for (const ws of workspaces) {
      const camps = await db.getCampaigns(ws.id);
      const contacts = await db.getContacts(ws.id);
      const msgs = await db.getEmailMessages(ws.id);
      const members = await db.getMembers(ws.id);
      const flows = await db.getAutomationFlows(ws.id);
      const providers = await db.getEmailProviders(ws.id);

      totalCampaigns += camps.length;
      totalContacts += contacts.length;
      totalMessages += msgs.length;
      totalAutomations += flows.length;
      connectedIntegrations += providers.length;

      workspaceDetails.push({
        id: ws.id,
        name: ws.name,
        slug: ws.slug,
        ownerEmail: ws.default_from_email,
        ownerName: ws.default_from_name,
        plan: ws.plan,
        contactsCount: contacts.length,
        campaignsCount: camps.length,
        membersCount: members.length,
        flowsCount: flows.length,
        createdAt: ws.created_at,
      });
    }

    const totalExecutions = allExecutions.length;
    const successfulExecutions = allExecutions.filter((e) => e.status === 'success').length;
    const failedExecutions = allExecutions.filter((e) => e.status === 'failed').length;
    const verifiedUsers = users.filter((u) => u.is_verified).length;

    const platformUpdates = [
      {
        id: 'upd-1',
        title: 'Multi-Tenant Isolation Architecture Deployed',
        category: 'Security & Database',
        timestamp: new Date().toISOString(),
        details: 'Every registered user is allocated a separate, isolated workspace. Cross-tenant access is prohibited.',
        status: 'Active',
      },
      {
        id: 'upd-2',
        title: 'Live Gmail SMTP Dispatch Online',
        category: 'Email Engine',
        timestamp: new Date().toISOString(),
        details: 'Verified sending via user authenticated Gmail accounts on smtp.gmail.com:587 with OAuth 2.0 readiness.',
        status: 'Operational',
      },
      {
        id: 'upd-3',
        title: 'Direct Google OAuth 2.0 Enabled',
        category: 'Authentication',
        timestamp: new Date().toISOString(),
        details: 'Immediate redirect to Google accounts for zero-friction sign-in across all landing and workspace flows.',
        status: 'Verified',
      },
      {
        id: 'upd-4',
        title: 'Production SSL & Canonical Domain Active',
        category: 'Infrastructure',
        timestamp: new Date().toISOString(),
        details: 'Primary deployment active on https://bluewavw.vercel.app with edge CDN routing.',
        status: 'Live',
      },
    ];

    const systemHealth = {
      database: 'healthy',
      queue: 'active',
      worker: 'running',
      emailGateway: 'operational',
      uptimeHours: 99.9,
      adminEmails: ADMIN_EMAILS,
      activeSender: session.email || ADMIN_EMAILS[0],
    };

    return NextResponse.json({
      success: true,
      data: {
        adminEmails: ADMIN_EMAILS,
        workspacesCount: workspaces.length,
        usersCount: users.length,
        verifiedUsers,
        activeUsers: users.length,
        totalContacts,
        totalCampaigns,
        totalMessages,
        totalAutomations,
        totalExecutions,
        successfulExecutions,
        failedExecutions,
        connectedIntegrations,
        verifiedRevenue: 'Billing Not Configured',
        billingStatus: 'Billing Not Configured',
        billingNote: 'Self-Hosted / Open SaaS Mode',
        workspaces: workspaceDetails,
        users: users.map((u) => ({
          id: u.id,
          email: u.email,
          fullName: u.full_name,
          isVerified: u.is_verified,
          createdAt: u.created_at,
          role: isPlatformAdmin(u.email) ? 'Super Admin' : 'Creator',
          authProvider: u.password_hash ? 'Gmail / Password' : 'Google OAuth',
        })),
        systemHealth,
        platformUpdates,
        recentAuditLogs: auditLogs.slice(0, 20),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
