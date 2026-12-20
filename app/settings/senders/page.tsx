'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Mail, CheckCircle2, AlertCircle, Plus, ShieldCheck, ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';

export default function SendersSettingsPage() {
  const [senders, setSenders] = useState<any[]>([
    {
      id: 'snd-1',
      name: 'Bluewave Team',
      email: 'hello@bluewave.mail',
      domain: 'bluewave.mail',
      verified: true,
      is_default: true,
    },
    {
      id: 'snd-2',
      name: 'Sarah Jenkins',
      email: 'sarah.designer@bluewave.mail',
      domain: 'bluewave.mail',
      verified: true,
      is_default: false,
    },
  ]);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleAddSender = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    const domain = email.split('@')[1] || '';
    const newSender = {
      id: `snd-${Date.now()}`,
      name,
      email,
      domain,
      verified: domain === 'bluewave.mail',
      is_default: false,
    };

    setSenders([...senders, newSender]);
    setName('');
    setEmail('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-bluewave-100 pb-5">
        <div>
          <Link href="/settings" className="text-xs font-semibold text-slate-500 hover:text-navy flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
          </Link>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight flex items-center gap-2">
            <Mail className="w-6 h-6 text-bluewave-600" />
            Sender Identities
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage the "From" names and addresses your subscribers will see in their inboxes.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Sender Identity
        </button>
      </div>

      <div className="bg-bluewave-50 p-4 rounded-xl border border-bluewave-200 text-xs text-bluewave-900 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-bluewave-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold block mb-0.5">Deliverability Requirement:</span>
          <span>
            To protect your domain reputation and prevent spam foldering, all sender identities must belong to a verified domain with active SPF and DKIM DNS records.{' '}
            <Link href="/settings/domains" className="font-semibold underline hover:text-bluewave-700">
              Manage Sender Domains &rarr;
            </Link>
          </span>
        </div>
      </div>

      {/* Senders List */}
      <div className="bg-white rounded-2xl border border-bluewave-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-500 uppercase">Authorized Senders ({senders.length})</span>
          <Link href="/settings/domains" className="text-xs font-semibold text-bluewave-600 hover:text-bluewave-800 flex items-center gap-1">
            Check Domain DNS <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100">
          {senders.map((s) => (
            <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-bluewave-100 flex items-center justify-center text-bluewave-700 font-bold text-xs">
                  {s.name.substring(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-navy">{s.name}</span>
                    {s.is_default && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-bluewave-100 text-bluewave-700">
                        Default
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 font-mono">{s.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {s.verified ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Domain Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    Pending DNS
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-bluewave-100">
            <h2 className="text-lg font-bold text-navy mb-1">Add Sender Identity</h2>
            <p className="text-xs text-slate-500 mb-4">Add a new sender name and email to send marketing emails from.</p>

            <form onSubmit={handleAddSender} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">From Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Marketing, Alex Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-bluewave-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">From Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="news@yourcompany.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-bluewave-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700"
                >
                  Add Sender
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
