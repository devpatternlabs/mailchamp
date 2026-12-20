'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'sent' | 'scheduled' | 'draft'>('all');
  const [toastMsg, setToastMsg] = useState('');

  const [overview, setOverview] = useState<any>(null);

  const fetchCampaigns = async () => {
    try {
      const [campRes, ovRes] = await Promise.all([
        fetch('/api/campaigns'),
        fetch('/api/analytics/overview').catch(() => null),
      ]);
      const data = await campRes.json();
      if (data.success) {
        setCampaigns(data.campaigns || []);
      }
      if (ovRes && ovRes.ok) {
        const ovData = await ovRes.json();
        if (ovData.success) {
          setOverview(ovData.overview);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleDuplicate = async (c: any) => {
    try {
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${c.name} (Copy)`,
          subject: c.subject,
          preview_text: c.preview_text || '',
          from_name: c.from_name,
          from_email: c.from_email,
          segment_id: c.segment_id,
          html_body: c.html_body,
          text_body: c.text_body,
          status: 'draft',
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Campaign duplicated successfully');
        fetchCampaigns();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('Campaign deleted');
        fetchCampaigns();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sentCount = campaigns.filter((c) => c.status === 'completed').length;
  const scheduledCount = campaigns.filter((c) => c.status === 'scheduled').length;
  const draftCount = campaigns.filter((c) => c.status === 'draft').length;

  const filtered = campaigns.filter((c) => {
    const text = `${c.name || ''} ${c.subject || ''}`.toLowerCase();
    const matchSearch = text.includes(search.toLowerCase());
    const matchStatus =
      filter === 'all'
        ? true
        : filter === 'sent'
        ? c.status === 'completed'
        : c.status === filter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="flex flex-col w-full pb-12">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-on-surface text-surface px-5 py-3 rounded-xl shadow-lg text-xs font-semibold z-50 animate-bounce">
          ✦ {toastMsg}
        </div>
      )}

      {/* Top Banner / Header Segment */}
      <div className="px-6 sm:px-8 pt-6 pb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-surface-container-lowest border-b border-surface-container-high/60">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-primary">Marketing Automation</span>
            <span className="text-outline">/</span>
            <span className="text-[11px] font-medium text-on-surface-variant">Campaigns</span>
          </div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight">Campaign Management</h1>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            href="/campaigns/new"
            className="bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary px-4 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center space-x-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Create Campaign</span>
          </Link>
        </div>
      </div>

      {/* Metric Overview Cards */}
      <div className="px-6 sm:px-8 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Campaigns */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-on-surface-variant">Total Campaigns</span>
            <div className="w-10 h-10 rounded-xl bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">campaign</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-on-surface">{campaigns.length}</span>
            <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
              {sentCount} sent
            </span>
          </div>
        </div>

        {/* Card 2: Emails Sent */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-on-surface-variant">Emails Sent</span>
            <div className="w-10 h-10 rounded-xl bg-secondary-container flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">mail</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-on-surface">{overview?.emailsProcessed ?? 0}</span>
            <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
              Verified SMTP
            </span>
          </div>
        </div>

        {/* Card 3: Avg Open Rate */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-on-surface-variant">Observed Open Rate</span>
            <div className="w-10 h-10 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[20px]">visibility</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-on-surface">
              {overview?.emailsProcessed > 0 && overview?.openRate !== undefined ? `${overview.openRate}%` : 'N/A'}
            </span>
            <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
              Approx.
            </span>
          </div>
        </div>

        {/* Card 4: Click-Through Rate */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-medium text-on-surface-variant">Observed Click Rate</span>
            <div className="w-10 h-10 rounded-xl bg-surface-container-high flex items-center justify-center text-on-surface-variant">
              <span className="material-symbols-outlined text-[20px]">ads_click</span>
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-bold text-on-surface">
              {overview?.emailsProcessed > 0 && overview?.clickRate !== undefined ? `${overview.clickRate}%` : 'N/A'}
            </span>
            <span className="text-[11px] font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
              Approx.
            </span>
          </div>
        </div>
      </div>

      {/* Search and Filter Toolbar */}
      <div className="px-6 sm:px-8 py-3 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Filter Tabs */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap shadow-sm ${
              filter === 'all'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            All Campaigns ({campaigns.length})
          </button>
          <button
            onClick={() => setFilter('sent')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'sent'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            Sent ({sentCount})
          </button>
          <button
            onClick={() => setFilter('scheduled')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'scheduled'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            Scheduled ({scheduledCount})
          </button>
          <button
            onClick={() => setFilter('draft')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              filter === 'draft'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            Drafts ({draftCount})
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center space-x-3">
          <div className="relative flex-1 lg:w-72">
            <span className="material-symbols-outlined absolute left-3 top-2.5 text-[20px] text-on-surface-variant">
              search
            </span>
            <input
              type="text"
              placeholder="Filter campaigns..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-surface-container-lowest text-xs text-on-surface pl-10 pr-4 py-2.5 rounded-xl border border-surface-container-high/60 outline-none focus:ring-2 focus:ring-primary transition-all shadow-sm"
            />
          </div>
          <div className="flex items-center space-x-1 bg-surface-container-lowest p-1 rounded-xl shadow-sm border border-surface-container-high/60">
            <button className="p-2 rounded-lg bg-surface-container text-on-surface transition-colors">
              <span className="material-symbols-outlined text-[18px]">view_list</span>
            </button>
            <button className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface transition-colors">
              <span className="material-symbols-outlined text-[18px]">grid_view</span>
            </button>
          </div>
        </div>
      </div>

      {/* Campaigns Table Section */}
      <div className="px-6 sm:px-8 py-3">
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container-high/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6">Campaign Details</th>
                  <th className="py-3.5 px-4">Channel</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Audience</th>
                  <th className="py-3.5 px-4">Performance</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-xs text-on-surface">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-on-surface-variant">
                      Loading workspace campaigns...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center">
                      <div className="flex flex-col items-center space-y-2">
                        <span className="material-symbols-outlined text-3xl text-on-surface-variant opacity-50">campaign</span>
                        <p className="text-sm font-bold text-on-surface">No campaigns created yet</p>
                        <p className="text-xs text-on-surface-variant max-w-sm">
                          Create your first email campaign to design, schedule, and track real-time delivery.
                        </p>
                        <Link
                          href="/campaigns/new"
                          className="mt-2 px-4 py-2 rounded-xl bg-primary text-on-primary font-bold text-xs hover:bg-primary-container transition-all"
                        >
                          Create Campaign
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((c, i) => (
                  <tr key={c.id || i} className="hover:bg-surface-container-low/50 transition-colors group">
                    <td className="py-4 px-6">
                      <div className="flex items-start space-x-3.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                            c.channel === 'SMS'
                              ? 'bg-tertiary-fixed text-tertiary'
                              : c.status === 'draft'
                              ? 'bg-surface-container-high text-on-surface-variant'
                              : 'bg-primary-fixed text-primary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[20px]">
                            {c.channel === 'SMS' ? 'sms' : c.status === 'draft' ? 'description' : 'mail'}
                          </span>
                        </div>
                        <div>
                          <Link
                            href={`/campaigns/${c.id}/editor`}
                            className="font-bold text-on-surface hover:text-primary transition-colors block text-xs"
                          >
                            {c.name}
                          </Link>
                          <span className="text-[11px] text-on-surface-variant">{c.subject}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${
                          c.channel === 'SMS'
                            ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                            : 'bg-secondary-container text-on-secondary-container'
                        }`}
                      >
                        {c.channel || 'Email'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium ${
                          c.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : c.status === 'scheduled'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-surface-container-high text-on-surface-variant'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                            c.status === 'completed'
                              ? 'bg-emerald-500'
                              : c.status === 'scheduled'
                              ? 'bg-amber-500'
                              : 'bg-outline'
                          }`}
                        ></span>
                        {c.status === 'completed' ? 'Sent' : c.status === 'scheduled' ? 'Scheduled' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-semibold text-xs">
                      {c.delivered_count !== undefined ? c.delivered_count.toLocaleString() : '0'}
                    </td>
                    <td className="py-4 px-4">
                      {c.status === 'completed' ? (
                        <div className="flex flex-col space-y-1">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-on-surface-variant">
                              Open: <strong className="text-on-surface">{c.open_rate || 'N/A'}</strong>
                            </span>
                            <span className="text-on-surface-variant">
                              Click: <strong className="text-on-surface">{c.click_rate || 'N/A'}</strong>
                            </span>
                          </div>
                          <div className="w-32 bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-primary h-full rounded-full"
                              style={{ width: `${c.open_pct || 0}%` }}
                            ></div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-on-surface-variant italic">
                          {c.status === 'scheduled' ? 'Pending dispatch' : 'Not applicable'}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end space-x-1 opacity-90 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/campaigns/${c.id}/report`}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                          title="View Analytics"
                        >
                          <span className="material-symbols-outlined text-[18px]">analytics</span>
                        </Link>
                        <Link
                          href={`/campaigns/${c.id}/editor`}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                          title="Edit Campaign"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </Link>
                        <button
                          onClick={() => handleDuplicate(c)}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-on-surface transition-colors"
                          title="Duplicate"
                        >
                          <span className="material-symbols-outlined text-[18px]">content_copy</span>
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="p-1.5 rounded-lg hover:bg-surface-container text-on-surface-variant hover:text-error transition-colors"
                          title="Delete"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-6 py-4 bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-surface-container-high/60">
            <span className="text-xs text-on-surface-variant">
              Showing <strong className="text-on-surface">{filtered.length}</strong> of <strong className="text-on-surface">{campaigns.length}</strong> campaigns
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
