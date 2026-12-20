'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, ShieldCheck, MailCheck, AlertTriangle } from 'lucide-react';

export default function UnsubscribePage({ params }: { params: { token: string } }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [unsubscribed, setUnsubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/unsubscribe/${params.token}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          setData(res);
        } else {
          setError(res.error || 'Invalid or expired unsubscribe link.');
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.token]);

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/unsubscribe/${params.token}`, { method: 'POST' });
      const resData = await res.json();
      if (resData.success) {
        setUnsubscribed(true);
      } else {
        alert(resData.error);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7faff] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-stroke p-8 shadow-card text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-ice text-bluewave-600 flex items-center justify-center font-extrabold text-2xl mx-auto shadow-sm">
          ✦
        </div>

        {loading ? (
          <div className="py-8 text-xs text-mutedText">Verifying unsubscribe link...</div>
        ) : error ? (
          <div className="space-y-3">
            <AlertTriangle className="w-8 h-8 text-rose-500 mx-auto" />
            <h2 className="text-lg font-bold text-navy">Link Expired or Invalid</h2>
            <p className="text-xs text-mutedText">{error}</p>
          </div>
        ) : unsubscribed ? (
          <div className="space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-extrabold text-navy">Unsubscribed Successfully</h2>
            <p className="text-xs text-mutedText leading-relaxed">
              <strong>{data.email}</strong> has been permanently removed from the mailing list of <strong>{data.workspaceName}</strong>. You will no longer receive marketing broadcasts.
            </p>
            <div className="pt-2 text-[11px] text-slate-400">
              Suppression ledger updated · RFC 8058 compliant
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-navy">Manage Email Preferences</h2>
              <p className="text-xs text-mutedText mt-1">
                You are managing subscriptions for <strong>{data.email}</strong> from <strong>{data.workspaceName}</strong>.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#f8faff] border border-stroke text-left text-xs space-y-1">
              <span className="text-[11px] text-slate-400 block font-semibold uppercase">Campaign</span>
              <strong className="text-navy block">{data.campaignName}</strong>
            </div>

            <button
              onClick={handleConfirm}
              disabled={submitting}
              className="w-full py-3 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 transition-all"
            >
              {submitting ? 'Updating suppression list...' : 'Confirm 1-Click Unsubscribe'}
            </button>

            <span className="text-[11px] text-slate-400 block">
              We respect your inbox and promptly honor all opt-out requests.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
