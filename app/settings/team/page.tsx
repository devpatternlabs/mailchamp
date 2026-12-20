'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, Shield, UserPlus, CheckCircle2 } from 'lucide-react';

export default function TeamSettingsPage() {
  const [members, setMembers] = useState<any[]>([
    { user_id: '1', user_email: 'creator@bluewave.mail', role: 'owner' },
    { user_id: '2', user_email: 'sarah.designer@bluewave.mail', role: 'editor' },
    { user_id: '3', user_email: 'alex.analyst@bluewave.mail', role: 'viewer' },
  ]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'editor' | 'viewer'>('editor');
  const [toastMsg, setToastMsg] = useState('');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setMembers([...members, { user_id: String(Date.now()), user_email: inviteEmail, role: inviteRole }]);
    setToastMsg(`Invitation sent to ${inviteEmail} as ${inviteRole}!`);
    setInviteEmail('');
    setTimeout(() => setToastMsg(''), 4000);
  };

  const tabs = [
    { name: 'General Profile', href: '/settings', active: false },
    { name: 'Sender Domains', href: '/settings/domains', active: false },
    { name: 'Team & Roles', href: '/settings/team', active: true },
    { name: 'Subscription & Quotas', href: '/settings/billing', active: false },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-navy text-white px-5 py-3 rounded-xl shadow-modal text-xs font-semibold z-50 animate-bounce">
          ✦ {toastMsg}
        </div>
      )}

      {/* Header */}
      <div>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Access Control</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Team Members & Permissions</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Role-based access control (RBAC) to delegate campaign drafting, audience management, and analytics viewing.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-stroke pb-1">
        {tabs.map((t) => (
          <Link
            key={t.name}
            href={t.href}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              t.active
                ? 'bg-bluewave-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-navy hover:bg-slate-100'
            }`}
          >
            {t.name}
          </Link>
        ))}
      </div>

      {/* Invite Member Card */}
      <div className="bg-white p-6 rounded-2xl border border-stroke shadow-card">
        <h3 className="text-sm font-bold text-navy mb-3">Invite Team Member</h3>
        <form onSubmit={handleInvite} className="flex flex-col sm:flex-row gap-3 text-xs">
          <input
            type="email"
            required
            placeholder="colleague@yourcompany.com"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-1 bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as any)}
            className="bg-[#f8faff] border border-stroke rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="admin">Admin (Manage settings & send)</option>
            <option value="editor">Editor (Draft & build journeys)</option>
            <option value="viewer">Viewer (Read-only analytics)</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl font-bold shadow-md shadow-bluewave-600/20"
          >
            Send Invite
          </button>
        </form>
      </div>

      {/* Members List */}
      <div className="bg-white rounded-2xl border border-stroke shadow-card overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f8faff] border-b border-stroke text-[11px] font-bold text-slate-500 uppercase">
            <tr>
              <th className="py-3.5 px-6">Member Email</th>
              <th className="py-3.5 px-6">Assigned Role</th>
              <th className="py-3.5 px-6">Permissions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stroke">
            {members.map((m) => (
              <tr key={m.user_id}>
                <td className="py-4 px-6 font-bold text-navy">{m.user_email}</td>
                <td className="py-4 px-6">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      m.role === 'owner'
                        ? 'bg-purple-50 text-purple-700'
                        : m.role === 'admin'
                        ? 'bg-blue-50 text-blue-700'
                        : m.role === 'editor'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {m.role.toUpperCase()}
                  </span>
                </td>
                <td className="py-4 px-6 text-slate-500">
                  {m.role === 'owner'
                    ? 'Full workspace ownership and billing authority'
                    : m.role === 'admin'
                    ? 'Campaign broadcast launch, contact CRM, and domain settings'
                    : m.role === 'editor'
                    ? 'Draft campaigns and visual automation flows'
                    : 'Read-only view of reports and dashboards'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
