'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  ShieldCheck,
  Send,
  Eye,
  MousePointer,
  AlertTriangle,
  Download,
  Info,
  Users,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertCircle,
  Mail,
  RefreshCw,
  GitFork,
} from 'lucide-react';

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchMetrics = () => {
    setLoading(true);
    fetch('/api/analytics/overview')
      .then((r) => r.json())
      .then((res) => {
        if (res.success) setData(res.overview);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const emailsProcessed = data?.emailsProcessed ?? 0;
  const likes = data?.likes ?? 0;
  const likesStatus = data?.likesStatus || 'Not Connected';
  const totalCustomers = data?.totalCustomers ?? 0;
  const totalExecutions = data?.totalExecutions ?? 0;
  const successfulExecutions = data?.successfulExecutions ?? 0;
  const failedExecutions = data?.failedExecutions ?? 0;

  const hasRealActivity = emailsProcessed > 0 || totalExecutions > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">Growth Intelligence</span>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">Analytics &amp; Deliverability</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Real-time delivery rates, engagement metrics, and mailbox reputation health from verified data.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={fetchMetrics}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold shadow-xs cursor-pointer transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            href="/automations/builder"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm shadow-blue-500/20 cursor-pointer transition-all"
          >
            <GitFork className="w-4 h-4" />
            <span>Open Builder</span>
          </Link>
        </div>
      </div>

      {/* 6 Primary Analysis Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Card 1: Emails Processed */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Emails Processed</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {emailsProcessed}
          </div>
          <span className="text-[11px] text-blue-600 font-bold mt-1 block">
            ● Live SMTP/Gmail
          </span>
        </div>

        {/* Card 2: Likes */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Likes</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {likes}
          </div>
          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 mt-1 inline-block">
            {likesStatus}
          </span>
        </div>

        {/* Card 3: Total Customers */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Customers</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {totalCustomers}
          </div>
          <span className="text-[11px] text-emerald-600 font-bold mt-1 block">
            Unique Recipients
          </span>
        </div>

        {/* Card 4: Total Executions */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Total Executions</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {totalExecutions}
          </div>
          <span className="text-[11px] text-indigo-600 font-bold mt-1 block">
            Automation Runs
          </span>
        </div>

        {/* Card 5: Successful Executions */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Successful Runs</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 tracking-tight">
            {successfulExecutions}
          </div>
          <span className="text-[11px] text-emerald-600 font-bold mt-1 block">
            Completed Cleanly
          </span>
        </div>

        {/* Card 6: Failed Executions */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500">Failed Runs</span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-rose-600 tracking-tight">
            {failedExecutions}
          </div>
          <span className="text-[11px] text-slate-400 font-bold mt-1 block">
            {failedExecutions > 0 ? 'Requires Review' : '0 Interrupted'}
          </span>
        </div>
      </div>

      {/* Grid: Deliverability & Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Engagement Trajectory Chart or Clean Empty State */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">7-Day Execution &amp; Delivery Trajectory</h3>
              <p className="text-xs text-slate-500">Live delivery events processed by Bluewave automation engine</p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              ● Deliverability Monitored
            </span>
          </div>

          {hasRealActivity ? (
            <div className="h-56 flex items-end gap-5 border-b border-slate-200 pb-3 pt-6 bg-slate-50/50 rounded-xl px-4">
              {(() => {
                const trajectory = data?.dailyTrajectory && data.dailyTrajectory.length > 0
                  ? data.dailyTrajectory
                  : [
                      { day: 'Mon', count: 0 },
                      { day: 'Tue', count: 0 },
                      { day: 'Wed', count: 0 },
                      { day: 'Thu', count: 0 },
                      { day: 'Fri', count: 0 },
                      { day: 'Sat', count: 0 },
                      { day: 'Sun', count: 0 },
                    ];
                const maxCount = Math.max(...trajectory.map((t: any) => t.count), 1);
                return trajectory.map((bar: any) => {
                  const pct = Math.max(8, Math.round((bar.count / maxCount) * 100));
                  return (
                    <div key={bar.day} className="flex-1 flex flex-col items-center gap-2 group relative">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] font-semibold py-1 px-2 rounded-md pointer-events-none z-10 whitespace-nowrap">
                        {bar.count} events
                      </div>
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-400 group-hover:from-blue-700 group-hover:to-cyan-300 transition-all"
                        style={{ height: `${pct}%` }}
                      ></div>
                      <span className="text-[11px] font-medium text-slate-400">{bar.day}</span>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <div className="h-56 border border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-50/50">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-slate-800">No Execution Events Recorded Yet</h4>
              <p className="text-[11px] text-slate-500 max-w-sm">
                Analytics start at clean zero metrics. Run your first automation in the Workflow Builder to generate live delivery trajectory charts.
              </p>
              <Link
                href="/automations/builder"
                className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 underline"
              >
                Go to Workflow Builder →
              </Link>
            </div>
          )}

          <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200/80 text-xs text-blue-900 leading-relaxed">
            <strong>Audit Integrity:</strong> Bluewave records genuine SMTP responses, RFC 8058 one-click unsubscribes, and verified database events without fabricating arbitrary analytics.
          </div>
        </div>

        {/* Deliverability Standards Explained */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>Deliverability Standards</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">SPF (Sender Policy Framework)</strong>
              <span className="text-slate-500 text-[11px]">Authorizes Bluewave servers to deliver emails on behalf of your domain name.</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">DKIM (DomainKeys Identified Mail)</strong>
              <span className="text-slate-500 text-[11px]">Cryptographic signature confirming that your message was not tampered with in transit.</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">DMARC Protection</strong>
              <span className="text-slate-500 text-[11px]">Strict enforcement policies instructing Gmail and Yahoo to reject spoofed impersonations.</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <strong className="text-slate-900 block mb-0.5">Suppression &amp; Bounce Guard</strong>
              <span className="text-slate-500 text-[11px]">Hard bounces and unsubscribes are immediately removed from sending queues.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
