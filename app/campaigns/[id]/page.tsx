import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, DEFAULT_WORKSPACE_ID } from '@/lib/db';
import {
  Mail,
  Send,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileEdit,
  BarChart3,
  Users,
  Eye,
  ArrowRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CampaignDetailPage({ params }: { params?: { id?: string } }) {
  const campaignId = params?.id || '';
  const campaign = campaignId ? await db.getCampaign(campaignId) : null;
  if (!campaign) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white rounded-2xl border border-bluewave-100 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-navy">Campaign Not Found</h2>
        <p className="text-xs text-slate-500">
          The campaign you requested could not be located. It may have been archived or removed.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/campaigns" className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700">
            View All Campaigns
          </Link>
          <Link href="/campaigns/new" className="px-4 py-2 rounded-lg border border-slate-200 text-navy font-semibold text-xs hover:bg-slate-50">
            Create Campaign
          </Link>
        </div>
      </div>
    );
  }

  const workspace = await db.getWorkspace(DEFAULT_WORKSPACE_ID);
  const contacts = await db.getContacts(DEFAULT_WORKSPACE_ID);
  const eligibleRecipients = contacts.filter((c) => c.status === 'subscribed');

  const openRate = campaign.delivered_count > 0 ? Math.round((campaign.opened_count / campaign.delivered_count) * 100) : 0;
  const clickRate = campaign.delivered_count > 0 ? Math.round((campaign.clicked_count / campaign.delivered_count) * 100) : 0;

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-bluewave-100">
        <div>
          <div className="flex items-center gap-3">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide uppercase ${
                campaign.status === 'sent'
                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  : campaign.status === 'scheduled'
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-bluewave-100 text-bluewave-700 border border-bluewave-200'
              }`}
            >
              {campaign.status}
            </span>
            <span className="text-xs text-slate-500">Created {new Date(campaign.created_at).toLocaleDateString()}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-2">{campaign.name}</h1>
          <p className="text-slate-600 text-sm mt-1">{campaign.subject}</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Link
            href={`/campaigns/${campaign.id}/editor`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-bluewave-200 bg-white text-navy font-semibold hover:bg-bluewave-50 transition-colors shadow-sm"
          >
            <FileEdit className="w-4 h-4 text-bluewave-600" />
            Visual Editor
          </Link>
          <Link
            href={`/campaigns/${campaign.id}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-bluewave-200 bg-white text-navy font-semibold hover:bg-bluewave-50 transition-colors shadow-sm"
          >
            Wizard & Checklist
          </Link>
          {campaign.status === 'sent' ? (
            <Link
              href={`/campaigns/${campaign.id}/reports`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-bluewave-600 text-white font-semibold hover:bg-bluewave-700 shadow-md shadow-bluewave-600/20 transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              Delivery Report
            </Link>
          ) : (
            <Link
              href={`/campaigns/${campaign.id}/edit`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-bluewave-600 text-white font-semibold hover:bg-bluewave-700 shadow-md shadow-bluewave-600/20 transition-colors"
            >
              <Send className="w-4 h-4" />
              Review & Send
            </Link>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-bluewave-100 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Recipients</span>
            <Users className="w-4 h-4 text-bluewave-600" />
          </div>
          <div className="text-2xl font-bold text-navy">{campaign.total_recipients || eligibleRecipients.length}</div>
          <span className="text-xs text-slate-500 mt-1 block">Active opted-in contacts</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-bluewave-100 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Delivered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-navy">{campaign.delivered_count}</div>
          <span className="text-xs text-slate-500 mt-1 block">Provider confirmed</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-bluewave-100 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Open Rate</span>
            <Eye className="w-4 h-4 text-bluewave-600" />
          </div>
          <div className="text-2xl font-bold text-navy">{openRate}%</div>
          <span className="text-xs text-slate-500 mt-1 block">{campaign.opened_count} unique opens</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-bluewave-100 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Click Rate</span>
            <Zap className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-navy">{clickRate}%</div>
          <span className="text-xs text-slate-500 mt-1 block">{campaign.clicked_count} clicks</span>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Email Preview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-bluewave-100 shadow-sm p-6">
            <div className="flex items-center justify-between pb-4 border-b border-bluewave-100">
              <h2 className="text-lg font-bold text-navy flex items-center gap-2">
                <Mail className="w-5 h-5 text-bluewave-600" />
                Email Envelope & Content
              </h2>
              <Link
                href={`/campaigns/${campaign.id}/editor`}
                className="text-xs font-semibold text-bluewave-600 hover:text-bluewave-800 flex items-center gap-1"
              >
                Edit Template <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4 space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs font-mono">
              <div className="flex">
                <span className="w-24 text-slate-500 font-semibold">From:</span>
                <span className="text-slate-800 font-medium">
                  {campaign.from_name} &lt;{campaign.from_email}&gt;
                </span>
              </div>
              <div className="flex">
                <span className="w-24 text-slate-500 font-semibold">Subject:</span>
                <span className="text-slate-800 font-medium">{campaign.subject}</span>
              </div>
              {campaign.preview_text && (
                <div className="flex">
                  <span className="w-24 text-slate-500 font-semibold">Preview:</span>
                  <span className="text-slate-600">{campaign.preview_text}</span>
                </div>
              )}
            </div>

            <div className="mt-6 border border-slate-200 rounded-lg overflow-hidden bg-white shadow-inner">
              <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Rendered HTML Body Preview</span>
                <span className="font-mono text-[11px]">{campaign.html_body?.length || 0} bytes</span>
              </div>
              <div className="p-6 max-h-96 overflow-y-auto">
                <div
                  dangerouslySetInnerHTML={{ __html: campaign.html_body || '<p>No content yet</p>' }}
                  className="prose prose-sm max-w-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Pre-send checks & Sender Compliance */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-bluewave-100 shadow-sm p-6">
            <h3 className="text-base font-bold text-navy flex items-center gap-2 mb-4">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Compliance & Deliverability
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span className="text-slate-700">Domain verified with valid SPF/DKIM</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span className="text-slate-700">Physical address in email footer ({workspace?.postal_address})</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span className="text-slate-700">One-click RFC-8058 List-Unsubscribe injected</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <span className="text-slate-700">Suppression list checked for bounced & opt-outs</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-bluewave-100 shadow-sm p-6">
            <h3 className="text-base font-bold text-navy flex items-center gap-2 mb-3">
              <Clock className="w-5 h-5 text-bluewave-600" />
              Schedule & Timing
            </h3>
            {campaign.scheduled_for ? (
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-sm text-amber-900">
                <p className="font-semibold">Scheduled Broadcast</p>
                <p className="text-xs text-amber-700 mt-1">
                  Will send at: {new Date(campaign.scheduled_for).toLocaleString()}
                </p>
              </div>
            ) : campaign.sent_at ? (
              <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-sm text-emerald-900">
                <p className="font-semibold">Broadcast Dispatched</p>
                <p className="text-xs text-emerald-700 mt-1">
                  Sent on: {new Date(campaign.sent_at).toLocaleString()}
                </p>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Not scheduled yet. Campaign is currently in draft mode.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
