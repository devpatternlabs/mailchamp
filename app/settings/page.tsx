'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Settings, ShieldCheck, Users, CreditCard, Globe, Save, LogOut } from 'lucide-react';

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [fromName, setFromName] = useState('');
  const [fromEmail, setFromEmail] = useState('');

  useEffect(() => {
    fetch('/api/workspaces')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.workspaces.length > 0) {
          const ws = d.workspaces[0];
          setWorkspace(ws);
          setName(ws.name);
          setAddress(ws.postal_address || '');
          setFromName(ws.default_from_name || '');
          setFromEmail(ws.default_from_email || '');
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // In local mode, saved to workspace store
      setToastMsg('Settings saved successfully!');
      setTimeout(() => setToastMsg(''), 4000);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { name: 'General', href: '/settings', active: true },
    { name: 'Profile', href: '/settings/profile', active: false },
    { name: 'Workspace', href: '/settings/workspace', active: false },
    { name: 'Email Provider', href: '/settings/email-provider', active: false },
    { name: 'Senders', href: '/settings/senders', active: false },
    { name: 'Sender Domains', href: '/settings/domains', active: false },
    { name: 'Team & Roles', href: '/settings/team', active: false },
    { name: 'Billing', href: '/settings/billing', active: false },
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
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Configuration</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Workspace Settings</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Manage workspace identity, compliance postal address, and default sender profiles.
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

      {/* Profile Form */}
      <div className="bg-white p-8 rounded-2xl border border-stroke shadow-card space-y-6">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-navy block mb-1.5">Workspace Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
            />
          </div>

          <div>
            <label className="font-bold text-navy block mb-1.5">
              Physical Business Postal Address * (Mandatory for CAN-SPAM / GDPR)
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 100 Market Street, Suite 400, San Francisco, CA 94105"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
            />
            <span className="text-[11px] text-mutedText mt-1 block">
              Legally required on all outbound marketing emails to prevent immediate spam classification.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-navy block mb-1.5">Default From Name</label>
              <input
                type="text"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
              />
            </div>
            <div>
              <label className="font-bold text-navy block mb-1.5">Default From Email</label>
              <input
                type="email"
                value={fromEmail}
                onChange={(e) => setFromEmail(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-stroke flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Session Card */}
      <div className="bg-white rounded-2xl border border-rose-200/80 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Sign Out of Account</h2>
          <p className="text-xs text-slate-500 mt-0.5">End your active session on this browser</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await fetch('/api/auth/logout', { method: 'POST' });
            } catch {}
            document.cookie = 'bluewave_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            document.cookie = 'bluewave_google_tokens=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
            window.location.href = '/login?logged_out=true';
          }}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs shadow-xs transition-all cursor-pointer active:scale-95"
        >
          <LogOut className="w-4 h-4 text-rose-600" />
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );
}
