'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  ArrowLeft,
  Sparkles,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Users,
  ShieldCheck,
  Mail,
  Zap,
  TrendingUp,
  Layers,
  ChevronRight,
  Eye,
} from 'lucide-react';

export default function GoogleSheetsAutomationPage() {
  const [sheetUrl, setSheetUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sheetData, setSheetData] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [followUpDays, setFollowUpDays] = useState(3);
  const [selectedTemplate, setSelectedTemplate] = useState('tmpl-promo-bluewave-exclusive');
  const [customSubject, setCustomSubject] = useState(
    'A special Bluewave offer is waiting for you, {{first_name}} | 30% Off'
  );
  const [sendResults, setSendResults] = useState<any>(null);
  const [previewContact, setPreviewContact] = useState<any>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const handleAnalyzeSheet = async () => {
    if (!sheetUrl.trim()) {
      setErrorMsg('Please enter a Google Sheets URL or ID');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const res = await fetch(`/api/automations/google-sheets?url=${encodeURIComponent(sheetUrl.trim())}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to connect and analyze spreadsheet');
      }

      setSheetData(json.data);
      if (json.data?.rows?.length > 0) {
        setPreviewContact(json.data.rows[0]);
      }
      showToast('✓ Successfully connected & analyzed Google Sheet!');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error connecting to Google Sheet');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sheetUrl.trim()) {
      handleAnalyzeSheet();
    }
  }, []);

  const handleExecuteSend = async (sendMode: 'send_all' | 'send_pending' | 'test_single', targetEmail?: string) => {
    setSending(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/automations/google-sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetUrl: sheetUrl.trim(),
          sendMode,
          targetEmail,
          templateId: selectedTemplate,
          customSubject,
          followUpDays,
          autoCreateFlow: true,
          useAiCopywriting: true,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Automated dispatch failed');
      }

      setSendResults(json);
      setSuccessMsg(json.message);
      showToast(`✓ ${json.message}`);

      // Refresh sheet analysis to reflect updated statuses
      handleAnalyzeSheet();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to dispatch automated emails');
    } finally {
      setSending(false);
    }
  };

  const handleCopyUpdatedCSV = () => {
    if (!sendResults?.updatedCSV) {
      showToast('No dispatch results yet to copy');
      return;
    }
    navigator.clipboard.writeText(sendResults.updatedCSV);
    showToast('✓ Updated CSV copied to clipboard! Paste it back into your Google Sheet.');
  };

  const handleDownloadCSV = () => {
    if (!sendResults?.updatedCSV) return;
    const blob = new Blob([sendResults.updatedCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bluewave-sheet-sync-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Downloaded updated CSV');
  };

  const analysis = sheetData?.analysis;
  const rows = sheetData?.rows || [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold z-50 animate-bounce flex items-center gap-2 border border-slate-700">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/automations"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-navy transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Automations</span>
        </Link>
        <span className="text-[11px] font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Live Google Sheets Engine
        </span>
      </div>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-navy via-bluewave-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-extrabold">
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Automated Google Sheets Email Workflow</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Connect Google Sheet & Automate Outreach
          </h1>
          <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
            Connect your live spreadsheet to analyze leads, auto-render personalized high-converting emails, and dispatch directly to the sheet&apos;s email addresses with automated follow-ups.
          </p>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-gradient-to-l from-emerald-500/20 to-transparent pointer-events-none blur-2xl"></div>
      </div>

      {/* 1. Google Sheets Connection Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-navy">Google Sheet Link / URL</h2>
              <p className="text-xs text-mutedText">Paste any public or view-shared Google Spreadsheet URL</p>
            </div>
          </div>

          {sheetData && (
            <a
              href={sheetData.sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-bluewave-600 hover:text-bluewave-800 hover:underline"
            >
              <span>Open in Google Sheets</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <input
              type="url"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/.../edit?usp=sharing"
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-xs text-slate-800 font-mono focus:ring-2 focus:ring-bluewave-500/20 focus:bg-white transition-all"
            />
          </div>
          <button
            type="button"
            onClick={handleAnalyzeSheet}
            disabled={loading}
            className="px-6 py-3 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-2xl font-extrabold text-xs shadow-md shadow-bluewave-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Analyzing Sheet...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Connect & Analyze Sheet</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      {/* 2. Automated Lead & Content Analysis Dashboard */}
      {!analysis && !loading && (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-extrabold text-navy">No Spreadsheet Connected Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Paste your Google Spreadsheet URL above with Column A (Name) and Column B (Mail ID) to extract your leads and launch autonomous AI email outreach.
          </p>
        </div>
      )}

      {analysis && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-mutedText block mb-1">
                Total Leads Found
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-navy">{analysis.totalRows}</span>
                <span className="text-xs text-emerald-600 font-bold">100% active</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-mutedText block mb-1">
                Deliverability Readiness
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-600">{analysis.deliverabilityScore}%</span>
                <span className="text-xs text-mutedText">Verified</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-mutedText block mb-1">
                Pending Initial Send
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-bluewave-600">{analysis.pendingCount}</span>
                <span className="text-xs text-mutedText">Leads</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-mutedText block mb-1">
                Follow-Up Due / Replied
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-indigo-600">
                  {analysis.repliedCount} <span className="text-xs font-normal text-mutedText">replied</span>
                </span>
              </div>
            </div>
          </div>

          {/* AI Executive Intelligence Analysis Card */}
          <div className="bg-gradient-to-br from-blue-50/70 via-indigo-50/40 to-slate-50 border border-blue-200/80 rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-blue-900">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Automated Lead & Campaign Analysis</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {analysis.executiveSummary}
            </p>
            <div className="pt-1 flex items-center gap-2 text-xs text-blue-950 font-bold">
              <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white text-[10px] uppercase tracking-wide">
                Recommendation
              </span>
              <span>{analysis.recommendedAction}</span>
            </div>
          </div>

          {/* 3. Interactive Lead Table from Sheet */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-navy">Connected Sheet Contacts</h3>
                <p className="text-xs text-mutedText">
                  Mapped columns from your Google Sheet with real-time status tracking
                </p>
              </div>

              {/* Dispatch Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleExecuteSend('send_all')}
                  disabled={sending}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  title="Send emails to all contacts in the sheet"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Sending...' : 'Send to All Contacts'}</span>
                </button>

                {analysis.pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleExecuteSend('send_pending')}
                    disabled={sending}
                    className="px-4 py-2 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Send Pending ({analysis.pendingCount})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Mail ID</th>
                    <th className="py-3 px-4">Sent Status</th>
                    <th className="py-3 px-4">Failed</th>
                    <th className="py-3 px-4">Follow Up</th>
                    <th className="py-3 px-4">Replied</th>
                    <th className="py-3 px-4 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {rows.map((row: any, idx: number) => {
                    const isPending =
                      !row.sentStatus ||
                      (!row.sentStatus.toLowerCase().includes('sent') &&
                        !row.sentStatus.toLowerCase().includes('delivered') &&
                        !row.sentStatus.includes('2026'));

                    return (
                      <tr key={idx} className="hover:bg-blue-50/30 transition-colors">
                        <td className="py-3 px-4 text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-3 px-4 font-bold text-navy flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-[10px]">
                            {row.name.charAt(0).toUpperCase()}
                          </div>
                          <span>{row.name}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-700">{row.email}</td>
                        <td className="py-3 px-4">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[10px]">
                              <Clock className="w-2.5 h-2.5" />
                              <span>Pending</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px]">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                              <span>{row.sentStatus}</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {row.failedReason ? (
                            <span className="text-rose-600 font-bold">{row.failedReason}</span>
                          ) : (
                            <span>—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-600">
                          {row.followUpDate ? (
                            <span className="font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-200 text-[10px] font-bold">
                              {row.followUpDate}
                            </span>
                          ) : (
                            <span>Auto (in {followUpDays}d)</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {row.repliedStatus ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-[10px]">
                              {row.repliedStatus}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleExecuteSend('test_single', row.email)}
                            disabled={sending}
                            className="px-3 py-1 bg-white hover:bg-slate-100 text-bluewave-600 border border-slate-200 rounded-lg text-[11px] font-bold transition-all shadow-2xs hover:border-bluewave-400"
                            title={`Send test email to ${row.email}`}
                          >
                            Send Test
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Campaign Options / Controls Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Campaign Template:</span>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-xs text-navy"
                  >
                    <option value="tmpl-promo-bluewave-exclusive">
                      Bluewave Exclusive Promotional Offer (30% OFF)
                    </option>
                    <option value="tmpl-welcome-1">Welcome & Onboarding Guide</option>
                    <option value="tmpl-saas-feature">Product Feature Announcement</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Follow-Up In:</span>
                  <select
                    value={followUpDays}
                    onChange={(e) => setFollowUpDays(Number(e.target.value))}
                    className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold text-xs text-navy"
                  >
                    <option value={2}>2 Days</option>
                    <option value={3}>3 Days (Recommended)</option>
                    <option value={5}>5 Days</option>
                    <option value={7}>7 Days</option>
                  </select>
                </div>
              </div>

              {/* Sync Back to Google Sheets options */}
              {sendResults?.updatedCSV && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyUpdatedCSV}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                    title="Copy CSV to clipboard so you can paste into your Google Sheet"
                  >
                    <Copy className="w-3.5 h-3.5 text-blue-600" />
                    <span>Copy Updated CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCSV}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl font-bold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Download CSV</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4. Automated Lead Intelligence Profiles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysis.leadProfiles.map((lead: any, idx: number) => (
              <div
                key={idx}
                className="bg-white rounded-3xl border border-slate-200 p-5 shadow-2xs space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-navy">{lead.name}</span>
                    <span className="text-[10px] font-mono text-mutedText">({lead.email})</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                    {lead.profile}
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-700 space-y-1">
                  <span className="font-extrabold text-[10px] uppercase tracking-wider text-slate-400 block">
                    Personalized Outreach Strategy
                  </span>
                  <p className="leading-relaxed font-medium">{lead.personalizedAngle}</p>
                </div>

                <div className="text-[11px] text-slate-500 font-medium truncate">
                  <span className="font-bold text-slate-700">Subject: </span>
                  <span>{lead.recommendedSubject}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
