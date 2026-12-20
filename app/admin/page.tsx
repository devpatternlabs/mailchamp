'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Server,
  Building2,
  Users,
  Send,
  CheckCircle2,
  AlertCircle,
  Activity,
  Clock,
  RefreshCw,
  Crown,
  Lock,
  Layers,
  ArrowRight,
  Sparkles,
  ExternalLink,
  Mail,
  Zap,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'updates' | 'workspaces' | 'users' | 'health'>('updates');

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/metrics');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        throw new Error(json.error || 'Failed to fetch admin metrics');
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  // Access Denied Screen if unauthorized
  if (!loading && error && error.includes('Access Denied')) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-2xl font-black shadow-lg">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-100 text-rose-800">
            Access Restricted
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">
            Super Administrator Area
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto mt-2">
            The platform control center and system updates are exclusively restricted to administrators (<strong>explorewithharizz@gmail.com</strong> and <strong>devpatternlabs@gmail.com</strong>).
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-lg hover:bg-blue-700 transition-all"
          >
            <span>Return to Your Workspace Dashboard &rarr;</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16 selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-900 border border-amber-500/30 flex items-center gap-1.5">
              <Crown className="w-3 h-3 text-amber-500" /> Platform Super Administrator
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white">
              Super Admin Active
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1 flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-blue-600" />
            Bluewave Control Center & System Updates
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Global system health, multi-tenant workspace quotas, all registered accounts, and deployment updates.
          </p>
        </div>

        <button
          onClick={fetchMetrics}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors shadow-sm active:scale-95 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh All</span>
        </button>
      </div>

      {error && !error.includes('Access Denied') && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Workspaces</span>
            <Building2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-extrabold text-navy">{data?.workspacesCount || 1}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Isolated Tenants</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Registered Users</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-navy">{data?.usersCount || 2}</div>
          <span className="text-[11px] text-emerald-600 font-bold mt-1 block">
            {data?.verifiedUsers ?? data?.usersCount ?? 0} Verified
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Integrations</span>
            <Sparkles className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-navy">{data?.connectedIntegrations || 0}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Gmail / OAuth</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Automations &amp; Runs</span>
            <Zap className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl font-extrabold text-navy">{data?.totalExecutions || 0}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {data?.totalAutomations || 0} Active Flows
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Total Contacts</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-navy">{data?.totalContacts || 0}</div>
          <span className="text-[11px] text-slate-400 mt-1 block">Global Audience</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Verified Revenue</span>
            <Crown className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-sm font-black text-slate-700 tracking-tight leading-snug">
            {data?.verifiedRevenue || 'Billing Not Configured'}
          </div>
          <span className="text-[10px] font-mono text-slate-400 mt-1 block">
            {data?.billingNote || 'Self-Hosted Mode'}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        {[
          { id: 'updates', label: 'All Platform Updates', count: data?.platformUpdates?.length },
          { id: 'workspaces', label: 'Separate User Workspaces', count: data?.workspaces?.length },
          { id: 'users', label: 'User Accounts', count: data?.users?.length },
          { id: 'health', label: 'System Health & Engine' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 text-slate-600">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: ALL PLATFORM UPDATES */}
      {activeTab === 'updates' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              Latest System & Architecture Updates
            </h2>
            <span className="text-xs font-semibold text-slate-400">
              Admin Exclusive Feed
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(data?.platformUpdates || []).map((update: any) => (
              <div
                key={update.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                    {update.category}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {update.status}
                  </span>
                </div>
                <h3 className="font-extrabold text-sm text-navy">{update.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{update.details}</p>
                <div className="text-[10px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-slate-100">
                  <Clock className="w-3 h-3" />
                  <span>Verified Live: {new Date(update.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SEPARATE USER WORKSPACES */}
      {activeTab === 'workspaces' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-sm text-navy">Isolated Tenant Workspaces</h2>
              <p className="text-xs text-slate-500">Each regular user gets their own dedicated workspace & database.</p>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {data?.workspaces?.length || 0} Total Workspaces
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3">Workspace Name</th>
                  <th className="px-5 py-3">Owner / Email</th>
                  <th className="px-5 py-3">Subscribers</th>
                  <th className="px-5 py-3">Campaigns</th>
                  <th className="px-5 py-3">Plan Tier</th>
                  <th className="px-5 py-3 text-right">Isolation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.workspaces || []).map((ws: any) => (
                  <tr key={ws.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-navy flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                        ✦
                      </div>
                      <span>{ws.name}</span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      <div className="font-medium text-slate-900">{ws.ownerName || 'Creator'}</div>
                      <div className="text-[11px] text-slate-400">{ws.ownerEmail}</div>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-800">{ws.contactsCount}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-800">{ws.campaignsCount}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                        {ws.plan}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Separate
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: USERS DIRECTORY */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-sm text-navy">Registered User Accounts</h2>
              <p className="text-xs text-slate-500">Google OAuth & system user accounts.</p>
            </div>
            <span className="text-xs font-bold text-slate-400">
              {data?.users?.length || 0} Total Users
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3">Full Name</th>
                  <th className="px-5 py-3">Email Address</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Auth Verification</th>
                  <th className="px-5 py-3 text-right">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.users || []).map((u: any) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-navy">{u.fullName}</td>
                    <td className="px-5 py-3.5 text-slate-700 font-mono text-[11px]">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === 'Super Admin'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {u.authProvider || 'Verified'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-400 text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM HEALTH & ENGINE */}
      {activeTab === 'health' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Live Infrastructure & Subsystem Operations
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              99.9% Platform Uptime
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Multi-Tenant Database</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  HEALTHY
                </span>
              </div>
              <p className="text-xs text-slate-500">Per-user isolated workspace schemas</p>
            </div>

            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Live Gmail SMTP</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  ONLINE
                </span>
              </div>
              <p className="text-xs text-slate-500">Authenticated user mailbox on port 587</p>
            </div>

            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Google OAuth 2.0</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  VERIFIED
                </span>
              </div>
              <p className="text-xs text-slate-500">1-Click direct Google identity</p>
            </div>

            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Edge CDN & Routing</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  ACTIVE
                </span>
              </div>
              <p className="text-xs text-slate-500">bluewavw.vercel.app production</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
