import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import {
  ArrowLeft,
  Mail,
  Send,
  Eye,
  MousePointer,
  AlertOctagon,
  UserX,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CampaignReportPage({ params }: { params?: { id?: string } }) {
  const campaignId = params?.id || '';
  const campaign = campaignId ? await db.getCampaign(campaignId) : null;
  if (!campaign) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white rounded-2xl border border-bluewave-100 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-navy">Report Not Found</h2>
        <p className="text-xs text-slate-500">
          The campaign delivery report you requested could not be located.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/campaigns" className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700">
            View All Campaigns
          </Link>
        </div>
      </div>
    );
  }

  const recipients = await db.getRecipients(params.id, DEFAULT_WORKSPACE_ID);
  const events = await db.getEventsForCampaign(params.id, DEFAULT_WORKSPACE_ID);

  const total = recipients.length;
  const delivered = recipients.filter((r) => ['delivered', 'opened', 'clicked'].includes(r.status)).length;
  const opened = recipients.filter((r) => ['opened', 'clicked'].includes(r.status)).length;
  const clicked = recipients.filter((r) => r.status === 'clicked').length;
  const bounced = recipients.filter((r) => r.status === 'bounced').length;
  const skipped = recipients.filter((r) => r.status === 'skipped').length;

  const deliveryRate = total > 0 ? ((delivered / total) * 100).toFixed(1) : '0.0';
  const openRate = delivered > 0 ? ((opened / delivered) * 100).toFixed(1) : '0.0';
  const clickRate = delivered > 0 ? ((clicked / delivered) * 100).toFixed(1) : '0.0';
  const bounceRate = total > 0 ? ((bounced / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-stroke pb-4">
        <div>
          <Link
            href="/campaigns"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Campaigns</span>
          </Link>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight">{campaign.name}</h1>
          <p className="text-xs text-mutedText mt-0.5">Subject: {campaign.subject}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            ● Status: {campaign.status.toUpperCase()}
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Delivered', value: `${deliveryRate}%`, sub: `${delivered} / ${total} messages`, icon: Send, color: 'text-bluewave-600' },
          { label: 'Open Rate', value: `${openRate}%`, sub: `${opened} unique opens`, icon: Eye, color: 'text-sky-500' },
          { label: 'Click Rate', value: `${clickRate}%`, sub: `${clicked} unique clicks`, icon: MousePointer, color: 'text-emerald-500' },
          { label: 'Bounce Rate', value: `${bounceRate}%`, sub: `${bounced} failed deliveries`, icon: AlertOctagon, color: 'text-rose-500' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white p-6 rounded-2xl border border-stroke shadow-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-mutedText">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.color}`} />
              </div>
              <div className="text-3xl font-extrabold text-navy tracking-tight">{kpi.value}</div>
              <div className="text-xs text-mutedText mt-1">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Recipients Log */}
      <div className="bg-white rounded-2xl border border-stroke shadow-card overflow-hidden">
        <div className="p-6 border-b border-stroke flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-navy">Recipient Delivery Ledger</h3>
            <p className="text-xs text-mutedText">Individual status and deliverability verification</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-ice/70 text-bluewave-700">
            {recipients.length} Recipients Tracked
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f8faff] border-b border-stroke text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6">Recipient ID</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6">Delivered At</th>
                <th className="py-3.5 px-6">Opened At</th>
                <th className="py-3.5 px-6">Error / Skip Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stroke">
              {recipients.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 px-6 font-mono text-xs text-slate-600">{r.id}</td>
                  <td className="py-4 px-6">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        r.status === 'delivered' || r.status === 'opened' || r.status === 'clicked'
                          ? 'bg-emerald-50 text-emerald-700'
                          : r.status === 'bounced'
                          ? 'bg-rose-50 text-rose-700'
                          : r.status === 'skipped'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {r.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-slate-500">
                    {r.delivered_at ? new Date(r.delivered_at).toLocaleTimeString() : '—'}
                  </td>
                  <td className="py-4 px-6 text-slate-500">
                    {r.opened_at ? new Date(r.opened_at).toLocaleTimeString() : '—'}
                  </td>
                  <td className="py-4 px-6 text-slate-400">
                    {r.skip_reason || r.last_error || 'Clean delivery'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
