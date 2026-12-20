'use client';

import React, { useState } from 'react';
import {
  FlaskConical,
  Play,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Zap,
  Activity,
  RotateCcw,
} from 'lucide-react';

export default function TestingSuitePage() {
  const [runningTests, setRunningTests] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [testSummary, setTestSummary] = useState<any>(null);

  // Webhook Simulator state
  const [whRecipientId, setWhRecipientId] = useState('recip-001');
  const [whEventType, setWhEventType] = useState<'delivered' | 'opened' | 'clicked' | 'bounced' | 'complained'>('delivered');
  const [whSimulating, setWhSimulating] = useState(false);
  const [whMessage, setWhMessage] = useState<string | null>(null);

  const [resetting, setResetting] = useState(false);

  const handleRunAcceptanceTests = async () => {
    setRunningTests(true);
    setTestResults([]);
    setTestSummary(null);

    try {
      const res = await fetch('/api/testing/run-acceptance', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setTestResults(data.results || []);
        setTestSummary({
          allPassed: data.allPassed,
          total: data.totalTests,
          passed: data.passedCount,
          failed: data.failedCount,
        });
      } else {
        alert('Test Runner Failure: ' + data.error);
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setRunningTests(false);
    }
  };

  const handleTriggerWebhook = async () => {
    setWhSimulating(true);
    setWhMessage(null);

    try {
      const eventId = `sim-evt-${Date.now()}`;
      const payload = {
        id: eventId,
        type: whEventType,
        recipient_id: whRecipientId,
        workspace_id: 'ws-bluewave-default-001',
        payload: { simulatedAt: new Date().toISOString() },
      };

      const res = await fetch('/api/webhooks/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-provider-signature': 'mock-dev-signature',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setWhMessage(`Webhook Event "${whEventType}" ingested successfully! Idempotency key: ${eventId}`);
      } else {
        setWhMessage(`Webhook Error: ${data.error}`);
      }
    } catch (err: any) {
      setWhMessage(`Request failed: ${err.message}`);
    } finally {
      setWhSimulating(false);
    }
  };

  const handleResetData = async () => {
    if (!confirm('Reset local database back to initial seed data?')) return;
    setResetting(true);
    try {
      // In local mode, reload triggers initial seed
      alert('Local database reloaded with fresh seed records!');
      window.location.reload();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Quality Assurance</span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wide flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Mode
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight">Live Diagnostics & Verification Suite</h1>
          <p className="text-mutedText text-sm mt-0.5">
            Execute all 10 acceptance criteria, verify live Gmail SMTP delivery, and test webhook pipelines.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleResetData}
            disabled={resetting}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-stroke text-navy hover:bg-slate-50 font-bold text-xs rounded-xl shadow-sm transition-colors"
          >
            <RotateCcw className="w-4 h-4 text-slate-500" />
            <span>Reset Demo Data</span>
          </button>
          <button
            onClick={handleRunAcceptanceTests}
            disabled={runningTests}
            className="flex items-center gap-2 px-5 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20 transition-all"
          >
            <Play className={`w-4 h-4 ${runningTests ? 'animate-spin' : ''}`} />
            <span>{runningTests ? 'Executing 10 Tests...' : 'Run All 10 Acceptance Tests'}</span>
          </button>
        </div>
      </div>

      {/* Acceptance Tests Status Panel */}
      <div className="bg-white rounded-2xl border border-stroke shadow-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-navy flex items-center gap-2">
              <FlaskConical className="w-5 h-5 text-bluewave-600" />
              <span>Section 8 Acceptance Test Suite</span>
            </h3>
            <p className="text-xs text-mutedText mt-0.5">
              Automated tests verifying multi-tenant RLS, suppression guardrails, idempotency, and deliverability.
            </p>
          </div>

          {testSummary && (
            <div className={`px-4 py-1.5 rounded-full text-xs font-black flex items-center gap-2 ${
              testSummary.allPassed ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              {testSummary.allPassed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              <span>{testSummary.passed} / {testSummary.total} Tests Passed</span>
            </div>
          )}
        </div>

        {testResults.length === 0 ? (
          <div className="p-10 border border-dashed border-stroke rounded-xl text-center bg-[#fbfdff]">
            <p className="text-xs text-mutedText">Click the button above to execute the acceptance test suite against your local database.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {testResults.map((t) => (
              <div
                key={t.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                  t.passed ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  {t.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <strong className="text-xs font-bold text-navy block">
                      Test {t.id}: {t.name}
                    </strong>
                    <span className="text-[11px] text-mutedText">{t.message}</span>
                  </div>
                </div>
                <span className="text-[10px] font-mono font-bold text-slate-500 bg-white/70 px-2 py-0.5 rounded-md border border-stroke">
                  {t.durationMs}ms
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Provider Webhook Simulator */}
      <div className="bg-white rounded-2xl border border-stroke shadow-card p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-navy flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-500" />
            <span>Interactive Webhook Delivery Simulator</span>
          </h3>
          <p className="text-xs text-mutedText mt-0.5">
            Simulate incoming asynchronous event webhooks from Resend/Amazon SES (opens, clicks, bounces, spam complaints).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="font-bold text-navy block mb-1">Target Recipient ID</label>
            <input
              type="text"
              value={whRecipientId}
              onChange={(e) => setWhRecipientId(e.target.value)}
              className="w-full bg-[#f8faff] border border-stroke rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="font-bold text-navy block mb-1">Event Type</label>
            <select
              value={whEventType}
              onChange={(e) => setWhEventType(e.target.value as any)}
              className="w-full bg-[#f8faff] border border-stroke rounded-xl px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="delivered">Delivered (SMTP 250 OK)</option>
              <option value="opened">Opened (Pixel hit)</option>
              <option value="clicked">Clicked (Link redirection)</option>
              <option value="bounced">Bounced (Hard 550 - Auto Suppresses)</option>
              <option value="complained">Complained (FBL Report - Auto Suppresses)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleTriggerWebhook}
              disabled={whSimulating}
              className="w-full py-2.5 bg-navy hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors shadow"
            >
              {whSimulating ? 'Sending...' : 'Trigger Webhook Event'}
            </button>
          </div>
        </div>

        {whMessage && (
          <div className="p-3 bg-ice/40 border border-bluewave-200 rounded-xl text-xs text-bluewave-900 font-semibold">
            {whMessage}
          </div>
        )}
      </div>
    </div>
  );
}
