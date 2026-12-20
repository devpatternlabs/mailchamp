import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { outreachStore } from '@/lib/outreach/store';
import { executionStore } from '@/lib/workflow/store';
import {
  Mail,
  Users,
  Zap,
  CheckCircle2,
  Circle,
  ArrowRight,
  Sheet,
  Sliders,
  Send,
  Building2,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getSession();
  if (!session.userId || !session.email) {
    redirect('/login?returnTo=/dashboard');
  }

  const workspaceId = session.workspaceId;
  const isSuperAdmin = session.isAdmin;

  const workspace = (await db.getWorkspace(workspaceId)) || (await db.getWorkspace(DEFAULT_WORKSPACE_ID));
  const contacts = await db.getContacts(workspaceId);
  const campaigns = await db.getCampaigns(workspaceId);
  const providerConfig = await db.getEmailProvider(workspaceId);
  const auditLogs = await db.getAuditLogs(workspaceId);
  const flows = await db.getAutomationFlows(workspaceId);

  // Outreach contacts scoped strictly to this workspace's campaign
  const campaignId = `camp-${workspaceId}-flow-ai-sheets-outreach`;
  const outreachContacts = outreachStore.getContacts(campaignId);
  const uniqueOutreachEmails = new Set(outreachContacts.map((c) => c.normalized_email));
  const totalCustomers = Math.max(contacts.length, uniqueOutreachEmails.size);
  
  // Real emails sent count for this workspace
  const outreachSent = outreachContacts.filter((c) => c.status === 'SENT').length;
  const dbMessages = await db.getEmailMessages(workspaceId);
  const dbSent = dbMessages.filter((m) => m.status === 'sent').length;
  const emailsProcessed = outreachSent + dbSent;

  // Real executions strictly scoped to this workspace
  const executions = executionStore.listExecutions({ workspaceId });
  const totalExecutions = executions.length;
  const successfulExecutions = executions.filter((e) => e.status === 'success').length;
  const failedExecutions = executions.filter((e) => e.status === 'failed').length;

  // Integration verification
  const isGmailConnected = Boolean(
    providerConfig?.gmail_oauth_refresh_token ||
    providerConfig?.gmail_oauth_access_token ||
    providerConfig?.smtp_pass
  );

  const googleConn = outreachStore.getGoogleConnection(workspaceId);
  const isGoogleConnected = Boolean(googleConn && googleConn.connection_status === 'connected');
  const sheetSource = outreachStore.getSheetSource(flows[0]?.id || `flow-${workspaceId}`);
  const isSheetConfigured = Boolean(sheetSource && sheetSource.spreadsheet_id);

  // Check if workspace is new / empty
  const isNewWorkspace = totalCustomers === 0 && emailsProcessed === 0 && totalExecutions === 0;

  return (
    <div className="flex flex-col w-full p-6 sm:p-8 space-y-6 sm:space-y-8">
      {/* Super Admin Top Banner */}
      {isSuperAdmin && (
        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center font-bold text-base shrink-0">
              👑
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-900">Platform Administrator</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-bold">
                  Super Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                You are managing the system root. Switch to the Admin Control Center to monitor all tenants and services.
              </p>
            </div>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all shrink-0"
          >
            <span>Admin Center &rarr;</span>
          </Link>
        </div>
      )}

      {/* Welcome & Quick Actions Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-[11px] font-bold text-blue-600 tracking-wider uppercase">
            Workspace Overview • {workspace?.name || 'Studio'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-1">
            Welcome back, {session.email ? session.email.split('@')[0] : 'Creator'}
          </h1>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            href="/automations/new"
            className="flex items-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all text-xs font-bold shadow-md shadow-blue-500/20"
          >
            <Zap className="w-4 h-4 mr-1.5" />
            <span>Create Automation</span>
          </Link>
        </div>
      </div>

      {/* Key Performance Metrics Bento Grid (Real Data) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Metric 1: Verified Emails Processed */}
        <div className="flex flex-col justify-between bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Emails Processed</span>
            <span className={`flex items-center text-[11px] font-bold px-2.5 py-1 rounded-full ${
              emailsProcessed > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
            }`}>
              <Mail className="w-3.5 h-3.5 mr-1" /> {emailsProcessed > 0 ? 'Live Deliveries' : 'No sends yet'}
            </span>
          </div>
          <div className="my-4">
            <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{emailsProcessed}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Verified Gmail &amp; SMTP sends</span>
            <Link href="/analytics" className="text-blue-600 font-bold hover:underline">
              Analytics &rarr;
            </Link>
          </div>
        </div>

        {/* Metric 2: Total Contacts / Recipients */}
        <div className="flex flex-col justify-between bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Contacts</span>
            <span className="flex items-center text-[11px] font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
              <Users className="w-3.5 h-3.5 mr-1" /> Audience CRM
            </span>
          </div>
          <div className="my-4 flex items-baseline space-x-2">
            <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{totalCustomers}</span>
            <span className="text-xs text-slate-500">Recipients in database</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-600 h-full rounded-full transition-all duration-500"
              style={{ width: totalCustomers > 0 ? '100%' : '0%' }}
            ></div>
          </div>
        </div>

        {/* Metric 3: Real Workflow Executions */}
        <div className="flex flex-col justify-between bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Executions</span>
            <span className="flex items-center text-[11px] font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full">
              <Zap className="w-3.5 h-3.5 mr-1" /> Workflows
            </span>
          </div>
          <div className="my-4 flex items-baseline space-x-2">
            <span className="text-4xl font-extrabold text-slate-900 tracking-tight">{totalExecutions}</span>
            <span className="text-xs text-emerald-600 font-semibold">{successfulExecutions} success</span>
            {failedExecutions > 0 && <span className="text-xs text-rose-600 font-semibold">({failedExecutions} failed)</span>}
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-indigo-600 h-full rounded-full transition-all duration-500"
              style={{
                width: totalExecutions > 0 ? `${Math.min(100, Math.round((successfulExecutions / totalExecutions) * 100))}%` : '0%',
              }}
            ></div>
          </div>
        </div>
      </div>

      {/* Onboarding Checklist for New Workspaces */}
      {isNewWorkspace && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
          <div className="max-w-3xl space-y-2 mb-6">
            <span className="text-xs font-bold text-blue-300 uppercase tracking-widest">Getting Started Checklist</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Set up your outreach pipeline in 6 steps
            </h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Complete the checklist below to link your Gmail account, connect your Google Sheet leads, and trigger your first autonomous AI workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Step 1: Connect Gmail */}
            <div className={`p-4 rounded-2xl border transition-all ${
              isGmailConnected ? 'bg-white/10 border-emerald-400/50' : 'bg-white/5 border-white/10'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 1</span>
                {isGmailConnected ? (
                  <span className="flex items-center text-emerald-400 text-xs font-bold gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Connected
                  </span>
                ) : (
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    <Circle className="w-3.5 h-3.5" /> Disconnected
                  </span>
                )}
              </div>
              <h3 className="font-bold text-sm text-white">Connect Gmail</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Configure your sender mailbox or Gmail OAuth connection to send authorized campaign emails.
              </p>
              <Link
                href="/settings/email-provider"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>{isGmailConnected ? 'Manage Mailbox' : 'Connect Mailbox'}</span>
                <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </div>

            {/* Step 2: Connect Google Sheets */}
            <div className={`p-4 rounded-2xl border transition-all ${
              isGoogleConnected ? 'bg-white/10 border-emerald-400/50' : 'bg-white/5 border-white/10'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 2</span>
                {isGoogleConnected ? (
                  <span className="flex items-center text-emerald-400 text-xs font-bold gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Connected
                  </span>
                ) : (
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    <Circle className="w-3.5 h-3.5" /> Disconnected
                  </span>
                )}
              </div>
              <h3 className="font-bold text-sm text-white">Connect Google Sheets</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Link your Google account with spreadsheet read &amp; update permissions.
              </p>
              <Link
                href="/automations/flow-ai-sheets-outreach/builder"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>{isGoogleConnected ? 'Connected' : 'Authorize Sheets'}</span>
                <ArrowRight className="w-3 h-3 ml-1" />
              </Link>
            </div>

            {/* Step 3: Select Spreadsheet */}
            <div className={`p-4 rounded-2xl border transition-all ${
              isSheetConfigured ? 'bg-white/10 border-emerald-400/50' : 'bg-white/5 border-white/10'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 3</span>
                {isSheetConfigured ? (
                  <span className="flex items-center text-emerald-400 text-xs font-bold gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Configured
                  </span>
                ) : (
                  <span className="text-slate-400 text-xs flex items-center gap-1">
                    <Circle className="w-3.5 h-3.5" /> Pending
                  </span>
                )}
              </div>
              <h3 className="font-bold text-sm text-white">Select a Spreadsheet</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Paste your custom Google Sheet URL and map columns (Name, Email, Status).
              </p>
              <Link
                href="/automations/flow-ai-sheets-outreach/builder"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>Select Sheet &rarr;</span>
              </Link>
            </div>

            {/* Step 4: Create Automation */}
            <div className="p-4 rounded-2xl border bg-white/5 border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 4</span>
                <span className="text-slate-400 text-xs flex items-center gap-1">
                  <Circle className="w-3.5 h-3.5" /> Pending
                </span>
              </div>
              <h3 className="font-bold text-sm text-white">Create Automation Flow</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Configure your multi-node canvas flow: Trigger &rarr; Sheets &rarr; Filter &rarr; AI &rarr; Gmail.
              </p>
              <Link
                href="/automations/new"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>Build Flow &rarr;</span>
              </Link>
            </div>

            {/* Step 5: Configure AI Email Content */}
            <div className="p-4 rounded-2xl border bg-white/5 border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 5</span>
                <span className="text-slate-400 text-xs flex items-center gap-1">
                  <Circle className="w-3.5 h-3.5" /> Pending
                </span>
              </div>
              <h3 className="font-bold text-sm text-white">Configure AI Email Content</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Set Gemini prompts to personalize subjects and body copy per recipient lead facts.
              </p>
              <Link
                href="/templates"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>Edit Prompts &rarr;</span>
              </Link>
            </div>

            {/* Step 6: Test & Activate */}
            <div className="p-4 rounded-2xl border bg-white/5 border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-blue-200">Step 6</span>
                <span className="text-slate-400 text-xs flex items-center gap-1">
                  <Circle className="w-3.5 h-3.5" /> Pending
                </span>
              </div>
              <h3 className="font-bold text-sm text-white">Test &amp; Activate Workflow</h3>
              <p className="text-[11px] text-slate-300 mt-1 mb-3">
                Run a single sample lead dry-run, review the drafted email, and set pacing to active.
              </p>
              <Link
                href="/automations/flow-ai-sheets-outreach/builder"
                className="inline-flex items-center text-xs font-bold text-blue-300 hover:text-white transition-colors"
              >
                <span>Launch Test &rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Middle Section: Quick Actions & Live Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Actions */}
        <div className="lg:col-span-4 flex flex-col bg-white rounded-2xl p-6 shadow-xs border border-slate-200 space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">Workspace Shortcuts</h2>
          <div className="flex flex-col space-y-2">
            <Link
              href="/automations"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Workflow Studio</div>
                  <div className="text-[11px] text-slate-500">Autonomous outreach &amp; follow-up</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <Link
              href="/audience"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Audience &amp; Leads CRM</div>
                  <div className="text-[11px] text-slate-500">Recipients, tags &amp; suppressions</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>

            <Link
              href="/settings/email-provider"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">Email &amp; SMTP Settings</div>
                  <div className="text-[11px] text-slate-500">Connected mailboxes &amp; keys</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Live Event Feed from Actual Database Records */}
        <div className="lg:col-span-8 flex flex-col bg-white rounded-2xl p-6 shadow-xs border border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Workspace Activity Audit</h2>
              <p className="text-xs text-slate-500 mt-0.5">Verified events logged to your isolated database</p>
            </div>
            <span className="text-[11px] text-slate-400 font-medium">Real Database Records</span>
          </div>

          {auditLogs && auditLogs.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0"></div>
                    <div>
                      <span className="font-bold text-slate-800">{log.action}</span>
                      <span className="text-slate-500 ml-1.5 font-mono text-[11px]">{log.entity_type}</span>
                    </div>
                  </div>
                  <span className="text-slate-400 text-[11px] shrink-0 font-mono">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 my-auto">
              <HelpCircle className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-700">No events logged yet</p>
              <p className="text-[11px] text-slate-500 max-w-xs mt-1">
                Actions executed in this workspace will be recorded and displayed here with accurate timestamps.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
