'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Building2, MapPin, Mail, Clock, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function WorkspaceSettingsPage() {
  const [name, setName] = useState('Bluewave Studio');
  const [slug, setSlug] = useState('bluewave-studio');
  const [postalAddress, setPostalAddress] = useState('100 Market Street, Suite 400, San Francisco, CA 94105');
  const [defaultFromName, setDefaultFromName] = useState('Bluewave Team');
  const [defaultFromEmail, setDefaultFromEmail] = useState('hello@bluewave.mail');
  const [timezone, setTimezone] = useState('America/Los_Angeles');

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg(null);

    try {
      const res = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          postal_address: postalAddress,
          default_from_name: defaultFromName,
          default_from_email: defaultFromEmail,
        }),
      });

      if (res.ok) {
        setSuccessMsg('Workspace configuration saved successfully.');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to update workspace');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="border-b border-bluewave-100 pb-5">
        <Link href="/settings" className="text-xs font-semibold text-slate-500 hover:text-navy flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
        </Link>
        <h1 className="text-2xl font-extrabold text-navy tracking-tight">Workspace Preferences</h1>
        <p className="text-sm text-slate-500 mt-1">
          Set up business name, default sender identities, and legal address required for anti-spam compliance.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-bluewave-50 flex items-center justify-center text-bluewave-600 border border-bluewave-100">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">General Workspace Details</h2>
              <p className="text-xs text-slate-500">Your organization name and unique URL handle</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Workspace Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">URL Identifier (Slug)</label>
              <input
                type="text"
                disabled
                value={slug}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-500"
              />
            </div>
          </div>
        </div>

        {/* Legal CAN-SPAM Address */}
        <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">Physical Postal Address (CAN-SPAM / GDPR)</h2>
              <p className="text-xs text-slate-500">Mandatory legal physical address injected into email footers</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Registered Business Address</label>
            <input
              type="text"
              required
              value={postalAddress}
              onChange={(e) => setPostalAddress(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600"
            />
            <span className="text-[11px] text-slate-500 mt-1 block">
              CAN-SPAM and international regulations strictly require a valid physical postal address in commercial emails.
            </span>
          </div>
        </div>

        {/* Default Sender */}
        <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 border border-indigo-100">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy">Default Campaign Sender</h2>
              <p className="text-xs text-slate-500">Default "From" name and email address pre-populated in new campaigns</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Default From Name</label>
              <input
                type="text"
                required
                value={defaultFromName}
                onChange={(e) => setDefaultFromName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Default From Email</label>
              <input
                type="email"
                required
                value={defaultFromEmail}
                onChange={(e) => setDefaultFromEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-bluewave-600 text-white font-semibold text-sm hover:bg-bluewave-700 disabled:opacity-50 shadow-sm"
          >
            {saving ? 'Saving Changes...' : 'Save Workspace Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
