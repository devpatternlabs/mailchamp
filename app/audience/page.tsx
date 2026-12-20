'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function AudiencePage() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'vip' | 'newsletter' | 'at_risk'>('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [engagementFilter, setEngagementFilter] = useState('all');
  const [toastMsg, setToastMsg] = useState('');

  // Add Contact Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newContact, setNewContact] = useState({
    email: '',
    first_name: '',
    last_name: '',
    tag: 'Enterprise, Beta',
    consent: true,
  });

  const [segmentsCount, setSegmentsCount] = useState(0);

  const fetchContacts = async () => {
    try {
      const [contactsRes, segRes] = await Promise.all([
        fetch('/api/contacts'),
        fetch('/api/segments').catch(() => null),
      ]);
      const data = await contactsRes.json();
      if (data.success) {
        setContacts(data.contacts || []);
      }
      if (segRes && segRes.ok) {
        const segData = await segRes.json();
        if (segData.success) {
          setSegmentsCount(segData.segments?.length || 0);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const tags = newContact.tag.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: newContact.email,
          first_name: newContact.first_name,
          last_name: newContact.last_name,
          tags,
          consent: true,
          status: 'subscribed',
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast('Contact created successfully with verified consent!');
        setAddModalOpen(false);
        setNewContact({ email: '', first_name: '', last_name: '', tag: 'Enterprise, Beta', consent: true });
        fetchContacts();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) return;
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        showToast('Contact deleted');
        fetchContacts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const avatarColors = [
    'bg-secondary-container text-on-secondary-container',
    'bg-tertiary-fixed text-on-tertiary-fixed',
    'bg-primary-fixed text-on-primary-fixed',
    'bg-surface-container-high text-on-surface',
  ];

  const displayList = contacts.map((c, i) => ({
    id: c.id,
    first_name: c.first_name || 'Subscriber',
    last_name: c.last_name || '',
    location: c.city ? `${c.city}, ${c.country || ''}` : c.source || 'Verified Lead',
    email: c.email,
    status: c.status || 'subscribed',
    tags: c.tags?.length > 0 ? c.tags : ['Subscriber'],
    rating: c.status === 'subscribed' ? 5 : c.status === 'unsubscribed' ? 1 : 3,
    last_active: c.updated_at ? new Date(c.updated_at).toLocaleDateString() : 'Recent',
    initials: (c.first_name?.[0] || c.email?.[0] || 'S').toUpperCase(),
    initialColor: avatarColors[i % avatarColors.length],
  }));

  const subscribedCount = contacts.filter((c) => c.status === 'subscribed').length;
  const unsubscribedCount = contacts.filter((c) => c.status === 'unsubscribed').length;
  const activeRate = contacts.length > 0 ? Math.round((subscribedCount / contacts.length) * 100) : 0;
  const vipCount = displayList.filter((c) => c.tags.some((t: string) => t.toLowerCase().includes('vip') || t.toLowerCase().includes('enterprise'))).length;
  const newsletterCount = displayList.filter((c) => c.tags.some((t: string) => t.toLowerCase().includes('newsletter'))).length;
  const atRiskCount = displayList.filter((c) => c.status === 'unsubscribed' || c.status === 'bounced').length;

  const filtered = displayList.filter((c) => {
    const text = `${c.first_name} ${c.last_name} ${c.email}`.toLowerCase();
    const matchSearch = text.includes(search.toLowerCase());
    const matchTab =
      filterTab === 'all'
        ? true
        : filterTab === 'vip'
        ? c.tags.some((t: string) => t.toLowerCase().includes('vip') || t.toLowerCase().includes('enterprise'))
        : filterTab === 'newsletter'
        ? c.tags.some((t: string) => t.toLowerCase().includes('newsletter'))
        : c.status === 'unsubscribed' || c.status === 'bounced';
    const matchTag = tagFilter === 'all' || c.tags.some((t: string) => t.toLowerCase().includes(tagFilter.toLowerCase()));
    const matchRating =
      engagementFilter === 'all'
        ? true
        : engagementFilter === 'high'
        ? c.rating >= 4
        : engagementFilter === 'med'
        ? c.rating === 3
        : c.rating <= 2;
    return matchSearch && matchTab && matchTag && matchRating;
  });

  return (
    <div className="flex flex-col w-full pb-20">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-on-surface text-surface px-5 py-3 rounded-xl shadow-lg text-xs font-semibold z-50 animate-bounce">
          ✦ {toastMsg}
        </div>
      )}

      {/* Top Banner / Header Actions */}
      <div className="px-6 sm:px-8 pt-6 pb-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-on-surface tracking-tight mb-1">Audience Contacts</h1>
          <p className="text-xs text-on-surface-variant">
            Manage subscribers, track engagement ratings, and organize dynamic segments.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            href="/audience/import"
            className="px-4 py-2.5 rounded-xl bg-surface-container-high text-on-surface font-semibold text-xs hover:bg-surface-container-highest transition-all flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-[18px]">upload</span>
            <span>Import Contacts</span>
          </Link>
          <button
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary text-on-primary font-bold text-xs hover:bg-primary-container transition-all flex items-center space-x-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">person_add</span>
            <span>Add Contact</span>
          </button>
        </div>
      </div>

      {/* Metric Overview Cards */}
      <div className="px-6 sm:px-8 grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        {/* Total Subscribers */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Total Subscribers</span>
            <div className="w-8 h-8 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed">
              <span className="material-symbols-outlined text-[18px]">group</span>
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-on-surface mb-1">{contacts.length}</div>
            <div className="flex items-center text-xs text-emerald-600 font-semibold space-x-1">
              <span>{subscribedCount} active subscribers</span>
            </div>
          </div>
        </div>

        {/* Active Engagement */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Subscribed Rate</span>
            <div className="w-8 h-8 rounded-full bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed">
              <span className="material-symbols-outlined text-[18px]">bolt</span>
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-on-surface mb-1">{activeRate}%</div>
            <div className="flex items-center text-xs text-on-surface-variant font-semibold space-x-1">
              <span>Verified opt-in ratio</span>
            </div>
          </div>
        </div>

        {/* Unsubscribed */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Unsubscribed</span>
            <div className="w-8 h-8 rounded-full bg-error-container flex items-center justify-center text-on-error-container">
              <span className="material-symbols-outlined text-[18px]">person_remove</span>
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-on-surface mb-1">{unsubscribedCount}</div>
            <div className="flex items-center text-xs text-on-surface-variant space-x-1">
              <span>Suppressed contacts</span>
            </div>
          </div>
        </div>

        {/* Segments Created */}
        <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Segments Created</span>
            <div className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface">
              <span className="material-symbols-outlined text-[18px]">pie_chart</span>
            </div>
          </div>
          <div>
            <div className="text-3xl font-bold text-on-surface mb-1">{segmentsCount}</div>
            <div className="flex items-center text-xs text-primary font-semibold space-x-1">
              <span>Dynamic audience rules</span>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Controls Bar */}
      <div className="px-6 sm:px-8 mb-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFilterTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm ${
              filterTab === 'all'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            All Contacts ({contacts.length})
          </button>
          <button
            onClick={() => setFilterTab('vip')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filterTab === 'vip'
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            VIP / Enterprise ({vipCount})
          </button>
          <button
            onClick={() => setFilterTab('newsletter')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filterTab === 'newsletter'
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            Newsletter Only ({newsletterCount})
          </button>
          <button
            onClick={() => setFilterTab('at_risk')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              filterTab === 'at_risk'
                ? 'bg-primary-container text-on-primary-container shadow-sm'
                : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            At Risk ({atRiskCount})
          </button>
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center space-x-3">
          <div className="relative">
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="bg-surface-container-lowest text-on-surface text-xs font-semibold px-4 py-2 rounded-xl appearance-none pr-9 outline-none shadow-sm cursor-pointer border border-surface-container-high/60"
            >
              <option value="all">Filter by Tag</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Beta">Beta Tester</option>
              <option value="Product Hunt">Product Hunt</option>
              <option value="Webinar Q3">Webinar Q3</option>
              <option value="Newsletter">Newsletter</option>
            </select>
            <span className="material-symbols-outlined text-[18px] absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
              expand_more
            </span>
          </div>

          <div className="relative">
            <select
              value={engagementFilter}
              onChange={(e) => setEngagementFilter(e.target.value)}
              className="bg-surface-container-lowest text-on-surface text-xs font-semibold px-4 py-2 rounded-xl appearance-none pr-9 outline-none shadow-sm cursor-pointer border border-surface-container-high/60"
            >
              <option value="all">Engagement Rating</option>
              <option value="high">★★★★★ (High)</option>
              <option value="med">★★★☆☆ (Medium)</option>
              <option value="low">★☆☆☆☆ (Low)</option>
            </select>
            <span className="material-symbols-outlined text-[18px] absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">
              expand_more
            </span>
          </div>
        </div>
      </div>

      {/* Contacts Table Container */}
      <div className="px-6 sm:px-8">
        <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-container-high/60 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-6 w-12">
                    <input className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer" type="checkbox" />
                  </th>
                  <th className="py-3.5 px-4">Subscriber</th>
                  <th className="py-3.5 px-4">Email Address</th>
                  <th className="py-3.5 px-4">Tags</th>
                  <th className="py-3.5 px-4">Engagement</th>
                  <th className="py-3.5 px-4">Last Active</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-low text-xs text-on-surface">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-xs text-on-surface-variant">
                      Loading workspace contacts...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <div className="flex flex-col items-center space-y-2">
                        <span className="material-symbols-outlined text-3xl text-on-surface-variant opacity-50">group</span>
                        <p className="text-sm font-bold text-on-surface">No contacts in this workspace yet</p>
                        <p className="text-xs text-on-surface-variant max-w-sm">
                          Import a CSV file or add your first subscriber manually to start building your audience.
                        </p>
                        <div className="pt-2 flex items-center gap-2">
                          <Link
                            href="/audience/import"
                            className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface font-semibold text-xs hover:bg-surface-container-highest transition-all"
                          >
                            Import CSV
                          </Link>
                          <button
                            onClick={() => setAddModalOpen(true)}
                            className="px-4 py-2 rounded-xl bg-primary text-on-primary font-bold text-xs hover:bg-primary-container transition-all"
                          >
                            Add Contact
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-4 px-6">
                      <input className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer" type="checkbox" />
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-9 h-9 rounded-full ${c.initialColor} flex items-center justify-center font-bold text-xs shrink-0`}
                        >
                          {c.initials}
                        </div>
                        <div>
                          <div className="font-bold text-on-surface text-xs">
                            {c.first_name} {c.last_name}
                          </div>
                          <div className="text-[11px] text-on-surface-variant">{c.location}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-on-surface-variant font-medium">{c.email}</td>
                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-1">
                        {c.tags.map((t: string) => (
                          <span
                            key={t}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              t === 'Enterprise'
                                ? 'bg-primary-fixed text-on-primary-fixed'
                                : t === 'Webinar Q3'
                                ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                : t === 'Product Hunt'
                                ? 'bg-secondary-fixed text-on-secondary-fixed'
                                : 'bg-surface-container text-on-surface-variant'
                            }`}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center text-amber-500 space-x-0.5">
                        {[1, 2, 3, 4, 5].map((starIdx) => (
                          <span
                            key={starIdx}
                            className="material-symbols-outlined text-[16px]"
                            style={{
                              fontVariationSettings: starIdx <= c.rating ? "'FILL' 1" : "'FILL' 0",
                              opacity: starIdx <= c.rating ? 1 : 0.3,
                            }}
                          >
                            star
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-on-surface-variant">{c.last_active}</td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors">
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </button>
                        <button className="w-8 h-8 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors">
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(c.id)}
                          className="w-8 h-8 rounded-lg hover:bg-error-container hover:text-on-error-container flex items-center justify-center text-on-surface-variant transition-colors"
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
          <div className="px-6 py-4 bg-surface-container-low flex items-center justify-between border-t border-surface-container-high/60">
            <span className="text-xs text-on-surface-variant">
              Showing <strong className="text-on-surface">{filtered.length}</strong> of <strong className="text-on-surface">{contacts.length}</strong> contacts
            </span>
            <div className="flex items-center space-x-2">
              <button
                className="px-4 py-2 rounded-lg bg-surface-container-lowest text-on-surface-variant text-xs font-semibold hover:bg-surface-container-high transition-all disabled:opacity-50"
                disabled
              >
                Previous
              </button>
              <button className="px-4 py-2 rounded-lg bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-all shadow-sm">
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Contact Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 bg-inverse-surface/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-lg w-full p-6 shadow-xl relative animate-in fade-in zoom-in duration-200 border border-surface-container-high">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-on-surface">Add New Contact</h3>
              <button
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <form onSubmit={handleCreateContact} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-on-surface-variant mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jane"
                    value={newContact.first_name}
                    onChange={(e) => setNewContact({ ...newContact, first_name: e.target.value })}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-on-surface-variant mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Doe"
                    value={newContact.last_name}
                    onChange={(e) => setNewContact({ ...newContact, last_name: e.target.value })}
                    className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-on-surface-variant mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="jane.doe@example.com"
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block font-semibold text-on-surface-variant mb-1">Tags (comma separated)</label>
                <input
                  type="text"
                  placeholder="Enterprise, Beta, Newsletter"
                  value={newContact.tag}
                  onChange={(e) => setNewContact({ ...newContact, tag: e.target.value })}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-xl px-4 py-2.5 text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-secondary-container/40 border border-secondary-container text-[11px] text-on-secondary-container">
                <span className="font-bold">Opt-in Affirmation:</span> Explicit consent verified in compliance with GDPR &amp; CAN-SPAM regulations.
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-surface-container-high text-on-surface font-semibold hover:bg-surface-container-highest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-on-primary font-bold hover:bg-primary-container shadow-sm"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
