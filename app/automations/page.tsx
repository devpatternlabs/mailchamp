'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function AutomationsPage() {
  const router = useRouter();
  const [flows, setFlows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [replies, setReplies] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'paused' | 'templates'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // New automation modal state
  const [newFlowName, setNewFlowName] = useState('Google Sheets AI Cold Outreach Engine');
  const [newFlowDesc, setNewFlowDesc] = useState('Extracts leads from Google Sheets, understands their business with Gemini AI, drafts personalized emails, and dispatches via Gmail.');
  const [newFlowTrigger, setNewFlowTrigger] = useState('google_sheets_sync');
  const [newFlowSheetUrl, setNewFlowSheetUrl] = useState('');
  const [newFlowAiModel, setNewFlowAiModel] = useState('gemini-1.5-flash');

  const [stats, setStats] = useState({
    totalLeads: 0,
    emailsSent: 0,
    emailsFailed: 0,
    followUpsScheduled: 0,
    followUpsSent: 0,
    repliesReceived: 0,
    interestedLeads: 0,
    notInterestedLeads: 0,
    meetingsRequested: 0,
  });

  // Reply simulation state
  const [simLeadEmail, setSimLeadEmail] = useState('devpatternlabs@gmail.com');
  const [simReplyText, setSimReplyText] = useState(
    'Hey, this looks really interesting. Can you send over a demo link or your calendar for Thursday?'
  );
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);

  const fetchFlowsAndData = async () => {
    try {
      const res = await fetch('/api/automations');
      const data = await res.json();
      if (data.success && data.flows) {
        setFlows(data.flows);
      }

      // Fetch real outreach stats (starts at 0 when no sheet is loaded)
      try {
        const cRes = await fetch('/api/outreach/flow-ai-sheets-outreach/contacts');
        const cData = await cRes.json();
        if (cData.success && cData.stats) {
          setStats((prev) => ({
            ...prev,
            totalLeads: cData.stats.total || 0,
            emailsSent: cData.stats.sent || 0,
            emailsFailed: cData.stats.failed || 0,
          }));
        }
      } catch (_) {}

      // Fetch monitored replies
      const rRes = await fetch('/api/automations/inbox-monitor');
      const rData = await rRes.json();
      if (rData.success && rData.replies) {
        setReplies(rData.replies);
        if (rData.replies.length > 0) {
          const interested = rData.replies.filter((r: any) => r.classification === 'INTERESTED').length;
          const meetings = rData.replies.filter((r: any) => r.classification === 'MEETING REQUESTED').length;
          const notInterested = rData.replies.filter((r: any) => r.classification === 'NOT INTERESTED').length;

          setStats((prev) => ({
            ...prev,
            repliesReceived: Math.max(prev.repliesReceived, rData.replies.length),
            interestedLeads: Math.max(prev.interestedLeads, interested),
            meetingsRequested: Math.max(prev.meetingsRequested, meetings),
            notInterestedLeads: Math.max(prev.notInterestedLeads, notInterested),
          }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFlowsAndData();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4500);
  };

  const handleToggleStatus = async (flow: any) => {
    if (!flow?.id) return;
    const nextStatus = flow.status === 'active' ? 'paused' : 'active';
    try {
      const endpoint = nextStatus === 'active' ? `/api/automations/${flow.id}/resume` : `/api/automations/${flow.id}/pause`;
      const res = await fetch(endpoint, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || `Flow ${nextStatus}`);
        fetchFlowsAndData();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateAutomation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newFlowName.trim()) {
      alert('Please enter a name for the automation flow.');
      return;
    }

    setCreating(true);
    try {
      const res = await fetch('/api/automations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newFlowName.trim(),
          description: newFlowDesc.trim(),
          trigger_type: newFlowTrigger,
          trigger_config: {
            sheetUrl: newFlowSheetUrl,
            aiModel: newFlowAiModel,
            sync_interval: 'hourly',
          },
          status: 'active',
          graph: {
            nodes: [],
            edges: [],
          },
        }),
      });

      const data = await res.json();
      if (data.success && data.flow) {
        showToast('Automation workflow created successfully!');
        setShowAddModal(false);
        fetchFlowsAndData();
        // Redirect to visual builder
        router.push(`/automations/${data.flow.id}/builder`);
      } else {
        alert(data.error || 'Failed to create automation flow.');
      }
    } catch (err: any) {
      alert(err.message || 'Network error creating automation.');
    } finally {
      setCreating(false);
    }
  };

  const handleSimulateReply = async () => {
    if (!simLeadEmail || !simReplyText) return;
    setSimulating(true);
    setSimResult(null);

    try {
      const res = await fetch('/api/automations/inbox-monitor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromEmail: simLeadEmail,
          bodyText: simReplyText,
          subject: 'Re: Exclusive 30% Off Bluewave for your business',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSimResult(data.result);
        showToast(`AI classified reply as: ${data.result.classification}`);
        fetchFlowsAndData();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSimulating(false);
    }
  };

  const filteredFlows = flows.filter((flow) => {
    if (activeTab === 'active') return flow.status === 'active';
    if (activeTab === 'paused') return flow.status === 'paused';
    return true;
  });

  return (
    <div className="flex flex-col w-full p-6 sm:p-8 space-y-8">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-on-surface text-surface px-5 py-3 rounded-xl shadow-lg text-xs font-semibold z-50 animate-bounce flex items-center space-x-2">
          <span className="material-symbols-outlined text-[18px] text-primary">check_circle</span>
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col max-w-2xl">
          <div className="flex items-center space-x-2 mb-1.5">
            <span className="px-3 py-1 bg-primary-container text-on-primary-container rounded-full text-[11px] uppercase tracking-wider font-bold">
              Autonomous Operations
            </span>
            <span className="inline-flex items-center space-x-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Live Engine Active</span>
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-on-surface tracking-tight">
            Automations & Journeys
          </h1>
          <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
            Design autonomous visual workflows, synchronize Google Sheets leads, execute Gemini AI personalized copywriting, and orchestrate Gmail outreach.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-all shadow-md flex items-center space-x-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Add Automation</span>
          </button>

          <Link
            href="/automations/builder"
            className="px-4 py-2.5 bg-surface-container text-on-surface rounded-xl text-xs font-bold hover:bg-surface-container-high transition-all flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-[18px]">account_tree</span>
            <span>Workflow Builder</span>
          </Link>

          <Link
            href="/automations/google-sheets"
            className="px-4 py-2.5 bg-surface-container text-on-surface rounded-xl text-xs font-bold hover:bg-surface-container-high transition-all flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-[18px]">table_chart</span>
            <span>Google Sheets Hub</span>
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        <div className="bg-surface-container-lowest p-5 rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Total Leads</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-on-surface">{stats.totalLeads}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant">from connected sheets</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">Emails Sent</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-emerald-600">{stats.emailsSent}</span>
          </div>
          <span className="text-[11px] text-emerald-700">via Gmail OAuth</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-primary uppercase tracking-wider">Follow-ups Sched</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-primary">{stats.followUpsScheduled}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant">+3d, +8d, +15d</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">Replies Recv</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-on-surface">{stats.repliesReceived}</span>
          </div>
          <span className="text-[11px] text-on-surface-variant">inbox monitored</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-emerald-200/60 shadow-sm flex flex-col justify-between bg-emerald-50/20">
          <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Interested</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-emerald-700">{stats.interestedLeads}</span>
          </div>
          <span className="text-[11px] text-emerald-800 font-semibold">AI Classified</span>
        </div>

        <div className="bg-surface-container-lowest p-5 rounded-xl border border-primary-container/30 shadow-sm flex flex-col justify-between bg-primary-container/5">
          <span className="text-[11px] font-bold text-primary uppercase tracking-wider">Meetings</span>
          <div className="my-2">
            <span className="text-2xl font-bold text-primary">{stats.meetingsRequested}</span>
          </div>
          <span className="text-[11px] text-primary font-semibold">Calls Requested</span>
        </div>
      </div>

      {/* Flagship Turnkey Pipeline Preview Hero */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-md border border-slate-700 relative overflow-hidden">
        <div className="max-w-3xl space-y-3 z-10 relative">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
            <span className="material-symbols-outlined text-[16px]">bolt</span>
            <span>Turnkey Multi-Node Outreach Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            n8n-Style Autonomous Cold Outreach Pipeline
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Fully automated lead extraction from Google Sheets, validation, Gemini AI reasoning for hyper-personalized messaging, human review, and timed Gmail dispatch.
          </p>

          <div className="pt-2 flex items-center space-x-3">
            <Link
              href="/automations/builder"
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-bold hover:bg-primary/90 transition-all shadow-md flex items-center space-x-2"
            >
              <span className="material-symbols-outlined text-[18px]">play_circle</span>
              <span>Launch Visual Workflow Builder</span>
            </Link>
            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-all border border-slate-700 flex items-center space-x-2"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Add Custom Flow</span>
            </button>
          </div>
        </div>

        {/* 8-Node Flow Visualizer Strip */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 flex items-center gap-2 overflow-x-auto pb-2 text-[11px]">
          <div className="px-3 py-2 bg-amber-950/40 border border-amber-600/40 rounded-xl text-amber-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">schedule</span>
            <span>Schedule Trigger</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-emerald-950/40 border border-emerald-600/40 rounded-xl text-emerald-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">table_chart</span>
            <span>Sheets Read</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-cyan-950/40 border border-cyan-600/40 rounded-xl text-cyan-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Filter Leads</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-purple-950/40 border border-purple-600/40 rounded-xl text-purple-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">psychology</span>
            <span>Gemini AI</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-rose-950/40 border border-rose-600/40 rounded-xl text-rose-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">drafts</span>
            <span>Create Draft</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-orange-950/40 border border-orange-600/40 rounded-xl text-orange-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">how_to_reg</span>
            <span>Review</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-blue-950/40 border border-blue-600/40 rounded-xl text-blue-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">send</span>
            <span>Gmail Dispatch</span>
          </div>
          <span className="text-slate-500">→</span>
          <div className="px-3 py-2 bg-emerald-950/40 border border-emerald-600/40 rounded-xl text-emerald-300 shrink-0 flex items-center space-x-1.5">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            <span>Update Row</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-surface-container-high/60 pb-3">
        {[
          { id: 'all', label: `All Workflows (${flows.length || 1})` },
          { id: 'active', label: `Active (${flows.filter((f) => f.status === 'active').length || 1})` },
          { id: 'paused', label: `Paused (${flows.filter((f) => f.status === 'paused').length || 0})` },
          { id: 'templates', label: 'Preset Templates (4)' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active Workflows Section */}
      {activeTab !== 'templates' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-on-surface">Configured Workflows</h2>
            <button
              onClick={() => setShowAddModal(true)}
              className="text-xs text-primary font-bold hover:underline flex items-center space-x-1"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              <span>Add New Automation</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(filteredFlows.length > 0 ? filteredFlows : flows).map((flow) => {
              const isFlagship = flow.id === 'flow-ai-sheets-outreach';
              const nodeCount = flow.graph?.nodes?.length || 8;

              return (
                <div
                  key={flow.id}
                  className={`bg-surface-container-lowest p-6 rounded-xl border shadow-sm transition-all flex flex-col justify-between hover:shadow-md ${
                    isFlagship ? 'border-primary/40 ring-1 ring-primary/20' : 'border-surface-container-high/60'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-[10px] uppercase font-bold px-2.5 py-1 rounded-full ${
                          flow.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        ● {flow.status || 'ACTIVE'}
                      </span>
                      <span className="text-xs text-on-surface-variant font-mono">v{flow.current_version || 1}</span>
                    </div>

                    <h3 className="font-bold text-base text-on-surface">{flow.name}</h3>
                    <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-2">
                      {flow.description || 'Automated multi-stage lead outreach and validation pipeline.'}
                    </p>
                  </div>

                  <div className="pt-4 mt-6 border-t border-surface-container-high/50 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 text-on-surface-variant text-[11px]">
                      <span className="material-symbols-outlined text-primary text-[16px]">account_tree</span>
                      <span>{nodeCount} Nodes Connected</span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleToggleStatus(flow)}
                        className="px-3 py-1.5 rounded-lg border border-surface-container-high bg-surface-container-low hover:bg-surface-container text-on-surface font-semibold text-xs flex items-center space-x-1 cursor-pointer transition-all"
                      >
                        <span className="material-symbols-outlined text-[14px]">
                          {flow.status === 'active' ? 'pause' : 'play_arrow'}
                        </span>
                        <span>{flow.status === 'active' ? 'Pause' : 'Resume'}</span>
                      </button>

                      <Link
                        href={`/automations/${flow.id}/builder`}
                        className="px-3.5 py-1.5 bg-primary hover:bg-primary-container text-on-primary font-bold rounded-lg text-xs flex items-center space-x-1 shadow-sm transition-all"
                      >
                        <span>Open Builder</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Presets / Templates Tab */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              title: 'Google Sheets AI Cold Outreach',
              desc: 'Extract leads from Google Sheets, generate personalized copy with Gemini AI, and dispatch via Gmail with pacing.',
              trigger: 'Google Sheets Sync (10s pacing)',
              nodes: 8,
            },
            {
              title: 'Multi-Stage Follow-up Drip',
              desc: 'Trigger follow-up emails at +3 days and +8 days if customer has not replied, automatically halted when interest detected.',
              trigger: 'Gmail Reply & Inactivity Trigger',
              nodes: 6,
            },
            {
              title: 'Inbound Webhook Lead Enrichment',
              desc: 'Receive real-time customer opt-ins, verify company details with Gemini, and classify target sales intent.',
              trigger: 'HTTPS REST Webhook',
              nodes: 5,
            },
            {
              title: 'Cart Abandonment Recovery',
              desc: 'Listen for Shopify cart abandonment webhooks and trigger a dynamic discount coupon email within 30 minutes.',
              trigger: 'E-commerce Event Trigger',
              nodes: 4,
            },
          ].map((template, idx) => (
            <div
              key={idx}
              className="bg-surface-container-lowest p-6 rounded-xl border border-surface-container-high/60 shadow-sm flex flex-col justify-between"
            >
              <div>
                <span className="px-2.5 py-0.5 bg-primary-container/20 text-primary text-[10px] font-bold rounded-full uppercase">
                  {template.trigger}
                </span>
                <h3 className="font-bold text-base text-on-surface mt-2.5">{template.title}</h3>
                <p className="text-xs text-on-surface-variant mt-1.5 leading-relaxed">{template.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-surface-container-high/40 flex items-center justify-between">
                <span className="text-[11px] text-on-surface-variant font-mono">{template.nodes} Nodes</span>
                <button
                  onClick={() => {
                    setNewFlowName(template.title);
                    setNewFlowDesc(template.desc);
                    setShowAddModal(true);
                  }}
                  className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-all"
                >
                  Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Monitored Replies & Intent Classification Tester */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
        {/* Real-time Monitored Replies Feed */}
        <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high/60 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="material-symbols-outlined text-primary text-[20px]">chat</span>
              <h3 className="font-bold text-base text-on-surface">Monitored Replies & AI Classifications</h3>
            </div>
            <span className="text-[11px] text-on-surface-variant font-mono">Live Gmail Polling</span>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto">
            {replies.length === 0 ? (
              <div className="p-8 text-center text-xs text-on-surface-variant border border-dashed border-surface-container-high rounded-xl">
                No customer replies detected yet. Use the tester to simulate an incoming lead email.
              </div>
            ) : (
              replies.map((reply, idx) => (
                <div key={idx} className="p-3.5 bg-surface-container-low border border-surface-container-high/60 rounded-xl space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-on-surface text-xs truncate max-w-[200px]">
                      {reply.leadEmail}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                        reply.classification === 'INTERESTED' || reply.classification === 'MEETING REQUESTED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : reply.classification === 'PRICE ENQUIRY'
                          ? 'bg-purple-100 text-purple-800'
                          : reply.classification === 'OUT OF OFFICE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-surface-container-highest text-on-surface'
                      }`}
                    >
                      {reply.classification}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant line-clamp-2">{reply.summary}</p>
                  <div className="flex items-center justify-between text-[10px] text-on-surface-variant pt-1">
                    <span>{reply.timestamp}</span>
                    {reply.followUpsCancelled && (
                      <span className="text-emerald-600 font-bold">✔ Follow-ups automatically stopped</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Interactive Reply Simulator for Testing Intent Classification */}
        <div className="bg-surface-container-lowest rounded-xl border border-surface-container-high/60 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="material-symbols-outlined text-primary text-[20px]">auto_awesome</span>
              <h3 className="font-bold text-base text-on-surface">Simulate Incoming Reply (Gemini AI Test)</h3>
            </div>
            <span className="text-[11px] text-on-surface-variant font-mono">Instant Intent Engine</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-on-surface font-semibold block mb-1">Lead Email Address</label>
              <input
                type="email"
                value={simLeadEmail}
                onChange={(e) => setSimLeadEmail(e.target.value)}
                className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="text-on-surface font-semibold block mb-1">Incoming Email Reply Content</label>
              <textarea
                rows={3}
                value={simReplyText}
                onChange={(e) => setSimReplyText(e.target.value)}
                placeholder="Paste customer reply here..."
                className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary transition-colors leading-relaxed"
              />
            </div>

            <button
              onClick={handleSimulateReply}
              disabled={simulating}
              className="w-full py-2.5 bg-primary text-on-primary font-bold rounded-xl text-xs flex items-center justify-center space-x-2 hover:bg-primary-container transition-all cursor-pointer shadow-sm"
            >
              <span className={`material-symbols-outlined text-[16px] ${simulating ? 'animate-spin' : ''}`}>
                auto_awesome
              </span>
              <span>{simulating ? 'Classifying with Gemini AI...' : 'Classify Reply & Sync Google Sheet'}</span>
            </button>

            {simResult && (
              <div className="p-3.5 bg-primary-container/10 border border-primary/30 rounded-xl space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-primary">Classification Result:</span>
                  <span className="font-mono font-bold text-xs text-primary bg-primary-container/20 px-2 py-0.5 rounded-full">
                    {simResult.classification}
                  </span>
                </div>
                <p className="text-[11px] text-on-surface leading-relaxed">{simResult.summary}</p>
                <div className="text-[10px] text-emerald-600 pt-1 font-semibold">
                  ✔ Google Sheet updated & all pending follow-ups cancelled.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive "+ Add Automation" Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest border border-surface-container-high rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-surface-container-high/60 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">alt_route</span>
                </div>
                <div>
                  <h3 className="font-bold text-base text-on-surface">Add New Automation</h3>
                  <p className="text-[11px] text-on-surface-variant">Create and configure an autonomous marketing flow</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-on-surface-variant hover:text-on-surface w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleCreateAutomation} className="space-y-4 text-xs">
              <div>
                <label className="text-on-surface font-semibold block mb-1">Automation Flow Name</label>
                <input
                  type="text"
                  required
                  value={newFlowName}
                  onChange={(e) => setNewFlowName(e.target.value)}
                  placeholder="e.g. Q4 Google Sheets Cold Outreach"
                  className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-on-surface font-semibold block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newFlowDesc}
                  onChange={(e) => setNewFlowDesc(e.target.value)}
                  placeholder="Describe the purpose and goals of this automation..."
                  className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-on-surface font-semibold block mb-1">Trigger Type</label>
                  <select
                    value={newFlowTrigger}
                    onChange={(e) => setNewFlowTrigger(e.target.value)}
                    className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary"
                  >
                    <option value="google_sheets_sync">Google Sheets Lead Sync</option>
                    <option value="webhook">Real-Time Webhook</option>
                    <option value="schedule">Schedule / Interval</option>
                    <option value="inbox_reply">Gmail Reply Classifier</option>
                  </select>
                </div>

                <div>
                  <label className="text-on-surface font-semibold block mb-1">AI Reasoning Engine</label>
                  <select
                    value={newFlowAiModel}
                    onChange={(e) => setNewFlowAiModel(e.target.value)}
                    className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary"
                  >
                    <option value="gemini-1.5-flash">Gemini 1.5 Flash (Fast)</option>
                    <option value="gemini-1.5-pro">Gemini 1.5 Pro (Deep)</option>
                  </select>
                </div>
              </div>

              {newFlowTrigger === 'google_sheets_sync' && (
                <div>
                  <label className="text-on-surface font-semibold block mb-1">Source Google Sheet URL</label>
                  <input
                    type="url"
                    value={newFlowSheetUrl}
                    onChange={(e) => setNewFlowSheetUrl(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full bg-surface-container border border-surface-container-high rounded-xl p-2.5 text-xs text-on-surface outline-none focus:border-primary font-mono text-[11px]"
                  />
                  <p className="text-[10px] text-on-surface-variant mt-1">
                    Auto-detects Column A (Name), Column B (Email), and updates Column C (Status: SENT).
                  </p>
                </div>
              )}

              <div className="pt-2 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-surface-container text-on-surface rounded-xl text-xs font-semibold hover:bg-surface-container-high transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-all shadow-md flex items-center space-x-2"
                >
                  <span className="material-symbols-outlined text-[16px]">add_circle</span>
                  <span>{creating ? 'Creating Automation...' : 'Create & Open Canvas'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}