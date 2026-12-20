'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShieldCheck, Plus, Check, RefreshCw, AlertCircle, Copy } from 'lucide-react';

export default function DomainsSettingsPage() {
  const [domains, setDomains] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newDomain, setNewDomain] = useState('');
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const fetchDomains = async () => {
    try {
      const res = await fetch('/api/domains');
      const data = await res.json();
      if (data.success) {
        setDomains(data.domains);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDomains();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;

    try {
      const res = await fetch('/api/domains', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: newDomain.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Domain ${newDomain} added! Please configure DNS records.`);
        setNewDomain('');
        fetchDomains();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleVerify = async (id: string) => {
    setVerifyingId(id);
    try {
      const res = await fetch(`/api/domains/${id}/verify`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(data.message);
        fetchDomains();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setVerifyingId(null);
    }
  };

  const tabs = [
    { name: 'General Profile', href: '/settings', active: false },
    { name: 'Sender Domains', href: '/settings/domains', active: true },
    { name: 'Team & Roles', href: '/settings/team', active: false },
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
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Configuration</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Sender Domain Authentication</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Authenticate your sending domain with DKIM, SPF, and DMARC to guarantee primary inbox delivery.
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

      {/* Add Domain Card */}
      <div className="bg-white p-6 rounded-2xl border border-stroke shadow-card">
        <h3 className="text-sm font-bold text-navy mb-3">Add Custom Sending Domain</h3>
        <form onSubmit={handleAddDomain} className="flex gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="e.g. mail.yourbrand.com"
            value={newDomain}
            onChange={(e) => setNewDomain(e.target.value)}
            className="flex-1 bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl font-bold shadow-md shadow-bluewave-600/20"
          >
            Add Domain
          </button>
        </form>
      </div>

      {/* Domain List */}
      <div className="space-y-4">
        {domains.map((dom) => (
          <div key={dom.id} className="bg-white rounded-2xl border border-stroke shadow-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-mutedText block">Domain</span>
                <strong className="text-base text-navy font-black">{dom.domain}</strong>
              </div>

              <div className="flex items-center gap-3">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    dom.verification_status === 'verified'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  ● {dom.verification_status.toUpperCase()}
                </span>

                {dom.verification_status !== 'verified' && (
                  <button
                    onClick={() => handleVerify(dom.id)}
                    disabled={verifyingId === dom.id}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${verifyingId === dom.id ? 'animate-spin' : ''}`} />
                    <span>Verify DNS</span>
                  </button>
                )}
              </div>
            </div>

            {/* DNS Records Table */}
            <div className="overflow-x-auto border border-stroke rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f8faff] border-b border-stroke text-[11px] font-bold text-slate-500 uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Host / Record Name</th>
                    <th className="py-2.5 px-4">Value / Target</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stroke">
                  <tr>
                    <td className="py-3 px-4 font-mono font-bold text-bluewave-600">TXT</td>
                    <td className="py-3 px-4 font-mono text-slate-600">@</td>
                    <td className="py-3 px-4 font-mono text-slate-600 truncate max-w-xs">{dom.spf_record}</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">SPF Configured</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-bold text-bluewave-600">CNAME / TXT</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{dom.dkim_token}</td>
                    <td className="py-3 px-4 font-mono text-slate-600 truncate max-w-xs">dkim.bluewave.mail</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">DKIM Signed</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-bold text-bluewave-600">TXT</td>
                    <td className="py-3 px-4 font-mono text-slate-600">_dmarc.{dom.domain}</td>
                    <td className="py-3 px-4 font-mono text-slate-600 truncate max-w-xs">{dom.dmarc_record}</td>
                    <td className="py-3 px-4 text-emerald-600 font-bold">DMARC Enforced</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
