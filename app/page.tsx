'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export default function BluewaveFrontPage() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [demoStatus, setDemoStatus] = useState('Sample workflow · Ready');
  const [demoButtonText, setDemoButtonText] = useState('▷  Run demo');
  const [isDemoRunning, setIsDemoRunning] = useState(false);

  // Interactive 4-step workflow runner matching reference app.js exactly
  const handleRunDemo = async () => {
    if (isDemoRunning) return;
    setIsDemoRunning(true);
    const logs = [
      'Reading sample lead from Google Sheet...',
      'Generating personalized AI email via Gemini...',
      'Simulating Gmail inbox dispatch...',
      'Recording status SENT in Google Sheets row...',
    ];

    for (let i = 0; i < 4; i++) {
      setDemoStep(i);
      setDemoStatus(logs[i]);
      await new Promise((resolve) => setTimeout(resolve, 850));
    }

    setDemoStep(null);
    setDemoStatus('Demo complete · 1 sample row marked SENT');
    setDemoButtonText('▷  Replay demo');
    setIsDemoRunning(false);
  };

  return (
    <div className="bluewave-page min-h-screen bg-gradient-to-b from-[#f6f6ff] via-[#f8f8ff] to-[#ffffff] text-[#171c42] font-sans antialiased selection:bg-[#3449ef] selection:text-white">
      <style jsx global>{`
        :root {
          --ink: #171c42;
          --blue: #3449ef;
          --muted: #545b75;
          --border: #dedff0;
        }
        @keyframes floatPlane {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-9px) rotate(1.8deg);
          }
        }
        .animate-float-plane {
          animation: floatPlane 6.5s ease-in-out infinite;
        }
        .orbit-ring {
          position: absolute;
          inset: 22% 2%;
          border: 1px dashed #c7c9f1;
          border-radius: 50%;
          transform: rotate(-24deg);
        }
        .sample-card {
          background: #ffffffef;
          box-shadow: 0 18px 36px -20px rgba(68, 67, 151, 0.4);
          transform: perspective(900px) rotateY(-3deg);
          transition: transform 0.4s ease;
        }
        .sample-card:hover {
          transform: perspective(900px) rotateY(0deg);
        }
      `}</style>

      {/* Main Container Shell */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-16">
        
        {/* ========================================================= */}
        {/* TOP NAVBAR                                                */}
        {/* ========================================================= */}
        <header className="flex items-center justify-between min-h-[84px] border-b border-[#dedff0] relative z-30">
          {/* Official Brand Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <img
              src="/bluewave-logo.png"
              alt="Bluewave"
              className="h-8 sm:h-9 object-contain group-hover:scale-105 transition-transform"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-[0.92rem] font-[550] text-[#171c42]">
            <a href="#tour-audience" className="hover:text-[#3449ef] transition-colors">Platform</a>
            <a href="#demo" className="hover:text-[#3449ef] transition-colors">Workflows</a>
            <a href="#tour-playbooks" className="hover:text-[#3449ef] transition-colors">Campaigns</a>
            <a href="#integrations" className="hover:text-[#3449ef] transition-colors">Integrations</a>
            <a href="#pricing" className="hover:text-[#3449ef] transition-colors">Pricing</a>
          </nav>

          {/* Right Action: Get Started */}
          <div className="flex items-center gap-3">
            <Link
              href="/login?returnTo=/dashboard"
              className="rounded-[9px] px-4 sm:px-5 py-2.5 bg-[#171c42] hover:bg-[#252c66] text-white text-[0.92rem] font-[620] shadow-md shadow-[#171c42]/15 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              Get Started
            </Link>

            {/* Mobile Menu Hamburger */}
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="md:hidden p-2 text-2xl text-[#171c42] focus:outline-none"
              aria-label="Toggle navigation"
            >
              ☰
            </button>
          </div>
        </header>

        {/* Mobile Dropdown Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border border-[#dedff0] rounded-2xl p-4 shadow-xl mb-4 space-y-2">
            <a
              href="#tour-audience"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#171c42] hover:bg-[#f6f6ff]"
            >
              Platform
            </a>
            <a
              href="#demo"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#171c42] hover:bg-[#f6f6ff]"
            >
              Workflows
            </a>
            <a
              href="#tour-playbooks"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#171c42] hover:bg-[#f6f6ff]"
            >
              Campaigns
            </a>
            <a
              href="#integrations"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#171c42] hover:bg-[#f6f6ff]"
            >
              Integrations
            </a>
            <a
              href="#pricing"
              onClick={() => setIsMenuOpen(false)}
              className="block px-3 py-2 rounded-lg font-semibold text-[#171c42] hover:bg-[#f6f6ff]"
            >
              Pricing
            </a>
          </div>
        )}

        <main>
          {/* ========================================================= */}
          {/* HERO SECTION                                              */}
          {/* ========================================================= */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.02fr_1fr] items-center min-h-[480px] lg:min-h-[580px] py-8 sm:py-12 relative">
            <div className="z-10 max-w-xl">
              {/* Pill badge */}
              <div className="inline-flex items-center gap-2 bg-[#eeedff] border border-[#dcdcf8] text-[#3e45ad] text-[0.86rem] px-3.5 py-1 rounded-full font-semibold mb-5">
                <span className="text-[#6255ee]">✦</span>
                <span>AI outreach platform</span>
              </div>

              {/* Main Heading */}
              <h1 className="text-5xl sm:text-6xl lg:text-[5.4rem] font-[570] leading-[0.98] tracking-[-0.075em] text-[#171c42] mb-5">
                Email outreach,<br />
                <em className="text-[#3449ef] not-italic">on autopilot.</em>
              </h1>

              {/* Subtitle */}
              <p className="text-[1.06rem] sm:text-[1.18rem] leading-[1.55] text-[#545b75] max-w-[490px] mb-7">
                Turn a sheet of leads into personal conversations. Design campaigns, build workflows, and let AI handle the follow-through.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  href="/login?returnTo=/dashboard"
                  className="rounded-[9px] px-6 py-3 bg-[#3449ef] hover:bg-[#253fe1] text-white font-[620] text-[0.96rem] shadow-lg shadow-[#3449ef]/25 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
                >
                  Get Started
                </Link>
                <a
                  href="#demo"
                  className="rounded-[9px] px-5 py-3 bg-white hover:bg-slate-50 border border-[#d4d6e8] text-[#171c42] font-[620] text-[0.96rem] flex items-center gap-2 shadow-xs transition-colors"
                >
                  <span className="text-xs">▷</span>
                  <span>Explore demo</span>
                </a>
              </div>
            </div>

            {/* Hero Art with Floating Paper Plane */}
            <div className="relative aspect-[1.28] w-full max-w-[540px] mx-auto mt-8 lg:mt-0">
              <div className="orbit-ring pointer-events-none" />
              <img
                src="/plane.webp"
                alt="Sculptural blue paper plane in flight"
                className="absolute inset-0 w-full h-[120%] -top-[10%] object-contain mix-blend-multiply animate-float-plane"
              />

              {/* Callout: Sheets connected */}
              <div className="absolute left-0 top-[20%] -rotate-6 flex items-center gap-2.5 text-[0.83rem] font-[650] border border-[#dfe1f4] bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg shadow-[#303a82]/10 z-10">
                <span className="px-1.5 py-0.5 rounded bg-[#dff8eb] text-[#168150] font-mono text-xs">▣</span>
                <span>Sheets connected</span>
              </div>

              {/* Callout: Email sent */}
              <div className="absolute right-[2%] bottom-[18%] rotate-6 flex items-center gap-2.5 text-[0.83rem] font-[650] border border-[#dfe1f4] bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-xl shadow-lg shadow-[#303a82]/10 z-10">
                <span className="px-1.5 py-0.5 rounded bg-[#e6eaff] text-[#3449ef] font-mono text-xs">✓</span>
                <span>Email sent</span>
              </div>
            </div>
          </section>

          {/* ========================================================= */}
          {/* INTEGRATION BAR                                           */}
          {/* ========================================================= */}
          <div id="integrations" className="border-y border-[#dedff0] flex flex-wrap justify-around items-center gap-4 py-5 my-8">
            <small className="text-[#666881] tracking-[0.12em] text-[0.75rem] font-[750]">WORKS WITH</small>
            <span className="flex items-center gap-2 font-[650] tracking-[-0.035em]">
              <b className="text-[#15975b] text-xl">▣</b> Google Sheets
            </span>
            <span className="flex items-center gap-2 font-[650] tracking-[-0.035em]">
              <b className="text-[#8664dc] text-xl">✦</b> Gemini
            </span>
            <span className="flex items-center gap-2 font-[650] tracking-[-0.035em]">
              <b className="text-[#d9574e] text-xl font-serif">M</b> Gmail
            </span>
            <span className="flex items-center gap-2 font-[650] tracking-[-0.035em]">
              <b className="text-[#171c42] text-xl">◩</b> Resend
            </span>
          </div>

          {/* ========================================================= */}
          {/* WORKFLOW STUDIO INTERACTIVE CONSOLE DEMO                  */}
          {/* ========================================================= */}
          <header className="mt-16 mb-6">
            <small className="text-[#5155af] tracking-[0.12em] text-[0.75rem] font-[750]">WORKFLOW STUDIO</small>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-[590] tracking-[-0.06em] leading-tight text-[#171c42] mt-2 mb-2">
              A clear path from lead to inbox.
            </h2>
            <p className="text-[#545b75] text-base">Follow a sample lead through four connected steps.</p>
          </header>

          <section id="demo" className="border border-[#ccd0ed] rounded-2xl overflow-hidden shadow-xl shadow-[#30428a]/10 mb-20 scroll-mt-24">
            {/* Console Top Bar */}
            <div className="flex flex-wrap items-center justify-between p-3.5 sm:px-5 bg-white border-b border-[#dedff0] gap-3">
              <div className="flex items-center gap-2 font-[650] text-sm">
                <span className="w-6 h-6 rounded bg-gradient-to-r from-[#697afa] to-[#253fe1] text-white inline-flex items-center justify-center font-bold text-xs -rotate-6">
                  ≋
                </span>
                <span>Workflow studio</span>
                <span className="text-[#616980] font-normal">/ &nbsp; Sheets outreach</span>
              </div>
              <button
                type="button"
                id="run"
                onClick={handleRunDemo}
                disabled={isDemoRunning}
                className="rounded-[9px] px-3.5 py-1.5 bg-[#3449ef] hover:bg-[#253fe1] disabled:opacity-50 text-white font-[620] text-xs shadow-sm transition-all cursor-pointer"
              >
                {demoButtonText}
              </button>
            </div>

            {/* Interactive Workspace Canvas */}
            <div className="flex border-b border-[#dedff0] bg-[#f5f6ff] bg-[radial-gradient(#c5c9e5_1px,transparent_1.3px)] bg-[size:15px_15px]">
              {/* Side Railing */}
              <div className="hidden sm:block p-4 bg-white/80 border-r border-[#dedff0] text-[#6e7394] leading-[2.2] font-mono select-none">
                ⌘<br />▣<br />Ÿ<br />◴
              </div>

              {/* 4 Flow Nodes */}
              <div className="flex-1 flex flex-wrap sm:flex-nowrap justify-around items-center p-6 sm:p-8 gap-4 relative">
                {/* Node 0: Google Sheets */}
                <div
                  className={`flex items-center gap-3 p-3 sm:px-4 rounded-xl border bg-white shadow-sm transition-all duration-300 ${
                    demoStep === 0
                      ? 'border-[#3449ef] shadow-lg shadow-[#3449ef]/25 ring-2 ring-[#3449ef]/30 -translate-y-1'
                      : 'border-[#dcdff4]'
                  }`}
                >
                  <b className="text-[#15975b] text-xl">▣</b>
                  <div>
                    <small className="block text-[11px] text-[#545b75] font-semibold">Google Sheets</small>
                    <strong className="block text-xs font-bold text-[#171c42]">Read leads</strong>
                  </div>
                </div>

                {/* Node 1: Gemini AI */}
                <div
                  className={`flex items-center gap-3 p-3 sm:px-4 rounded-xl border bg-white shadow-sm transition-all duration-300 ${
                    demoStep === 1
                      ? 'border-[#3449ef] shadow-lg shadow-[#3449ef]/25 ring-2 ring-[#3449ef]/30 -translate-y-1'
                      : 'border-[#dcdff4]'
                  }`}
                >
                  <b className="text-[#8664dc] text-xl">✦</b>
                  <div>
                    <small className="block text-[11px] text-[#545b75] font-semibold">Gemini AI</small>
                    <strong className="block text-xs font-bold text-[#171c42]">Write email</strong>
                  </div>
                </div>

                {/* Node 2: Gmail Send */}
                <div
                  className={`flex items-center gap-3 p-3 sm:px-4 rounded-xl border bg-white shadow-sm transition-all duration-300 ${
                    demoStep === 2
                      ? 'border-[#3449ef] shadow-lg shadow-[#3449ef]/25 ring-2 ring-[#3449ef]/30 -translate-y-1'
                      : 'border-[#dcdff4]'
                  }`}
                >
                  <b className="text-[#d9574e] text-xl">✉</b>
                  <div>
                    <small className="block text-[11px] text-[#545b75] font-semibold">Gmail</small>
                    <strong className="block text-xs font-bold text-[#171c42]">Send email</strong>
                  </div>
                </div>

                {/* Node 3: Update Row */}
                <div
                  className={`flex items-center gap-3 p-3 sm:px-4 rounded-xl border bg-white shadow-sm transition-all duration-300 ${
                    demoStep === 3
                      ? 'border-[#3449ef] shadow-lg shadow-[#3449ef]/25 ring-2 ring-[#3449ef]/30 -translate-y-1'
                      : 'border-[#dcdff4]'
                  }`}
                >
                  <b className="text-[#15975b] text-xl">▤</b>
                  <div>
                    <small className="block text-[11px] text-[#545b75] font-semibold">Google Sheets</small>
                    <strong className="block text-xs font-bold text-[#171c42]">Update row</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Console Footer */}
            <div className="flex items-center justify-between p-3.5 sm:px-5 bg-white text-xs text-[#616980]">
              <span className="font-mono font-semibold text-[#3449ef]" role="status">
                {demoStatus}
              </span>
              <span>1 sample lead</span>
            </div>
          </section>

          {/* ========================================================= */}
          {/* THE PLATFORM - 3 OVERVIEW CARDS                           */}
          {/* ========================================================= */}
          <header className="mt-20 mb-6">
            <small className="text-[#5155af] tracking-[0.12em] text-[0.75rem] font-[750]">THE PLATFORM</small>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-[590] tracking-[-0.06em] leading-tight text-[#171c42] mt-2 mb-2">
              One workspace for the whole campaign.
            </h2>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-16">
            <article className="p-6 rounded-2xl bg-white border border-[#dedff0] hover:border-[#3449ef]/50 shadow-sm transition-all hover:-translate-y-1">
              <i className="not-italic text-2xl text-[#3449ef] block mb-3">⌘</i>
              <h3 className="text-lg font-bold text-[#171c42] mb-2">Build the flow</h3>
              <p className="text-sm text-[#545b75] leading-relaxed mb-4">
                Connect triggers, decisions, review queues, and paced sends on a visual canvas.
              </p>
              <Link href="/automations/flow-ai-sheets-outreach/builder" className="text-xs font-bold text-[#3449ef] hover:underline">
                Explore workflows →
              </Link>
            </article>

            <article className="p-6 rounded-2xl bg-white border border-[#dedff0] hover:border-[#3449ef]/50 shadow-sm transition-all hover:-translate-y-1">
              <i className="not-italic text-2xl text-[#3449ef] block mb-3">✉</i>
              <h3 className="text-lg font-bold text-[#171c42] mb-2">Design the email</h3>
              <p className="text-sm text-[#545b75] leading-relaxed mb-4">
                Build responsive messages with reusable blocks for images, text, and calls to action.
              </p>
              <Link href="/campaigns" className="text-xs font-bold text-[#3449ef] hover:underline">
                Explore campaigns →
              </Link>
            </article>

            <article className="p-6 rounded-2xl bg-white border border-[#dedff0] hover:border-[#3449ef]/50 shadow-sm transition-all hover:-translate-y-1">
              <i className="not-italic text-2xl text-[#3449ef] block mb-3">◴</i>
              <h3 className="text-lg font-bold text-[#171c42] mb-2">Read the response</h3>
              <p className="text-sm text-[#545b75] leading-relaxed mb-4">
                Classify replies, stop follow-ups, and track campaign activity.
              </p>
              <Link href="/analytics" className="text-xs font-bold text-[#3449ef] hover:underline">
                Explore platform →
              </Link>
            </article>
          </div>

          {/* Tour Links Navigation Bar */}
          <nav className="flex items-center gap-2.5 flex-wrap my-14" aria-label="Jump to a homepage section">
            <a href="#tour-audience" className="px-4 py-1.5 rounded-full bg-[#f6f7ff] hover:bg-[#eeedff] border border-[#dedff0] text-xs font-semibold text-[#171c42] transition-colors">
              Audience
            </a>
            <a href="#tour-copywriting" className="px-4 py-1.5 rounded-full bg-[#f6f7ff] hover:bg-[#eeedff] border border-[#dedff0] text-xs font-semibold text-[#171c42] transition-colors">
              AI Copywriting
            </a>
            <a href="#tour-inbox" className="px-4 py-1.5 rounded-full bg-[#f6f7ff] hover:bg-[#eeedff] border border-[#dedff0] text-xs font-semibold text-[#171c42] transition-colors">
              Reply Inbox
            </a>
            <a href="#tour-analytics" className="px-4 py-1.5 rounded-full bg-[#f6f7ff] hover:bg-[#eeedff] border border-[#dedff0] text-xs font-semibold text-[#171c42] transition-colors">
              Analytics
            </a>
            <a href="#tour-playbooks" className="px-4 py-1.5 rounded-full bg-[#f6f7ff] hover:bg-[#eeedff] border border-[#dedff0] text-xs font-semibold text-[#171c42] transition-colors">
              Playbooks
            </a>
          </nav>

          {/* ========================================================= */}
          {/* FEATURE SPREAD 1: AUDIENCE                                */}
          {/* ========================================================= */}
          <section id="tour-audience" className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-20 py-14 border-b border-[#dedff0] scroll-mt-20">
            <div>
              <small className="text-[#4d52a5] tracking-[0.1em] text-[0.8rem] font-[750]">AUDIENCE</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] my-3">
                Choose who enters the workflow.
              </h2>
              <p className="text-[#545b75] text-base leading-relaxed max-w-[53ch] mb-6">
                A lead list can serve several campaigns. Turn the fields you already collect into a group with a clear reason to hear from you.
              </p>
              <Link
                href="/audience"
                className="inline-block px-5 py-2.5 rounded-[9px] bg-white border border-[#d4d6e8] hover:bg-slate-50 text-sm font-[620] text-[#171c42] transition-colors"
              >
                Explore audience
              </Link>
            </div>

            <figure className="p-6 sm:p-10 rounded-2xl bg-[radial-gradient(ellipse_at_80%_0%,#f4faff,transparent_70%),#dfe9ff] overflow-hidden">
              <figcaption className="text-xs uppercase tracking-[0.08em] font-bold text-[#4d52a5] mb-2">
                Segment preview
              </figcaption>
              <div className="sample-card rounded-xl border border-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e9e9f2] pb-3 font-[650] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#777ae5]" />
                  <span>Local studios</span>
                </div>
                <dl className="divide-y divide-[#e9e9f2] text-xs sm:text-sm">
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Region</dt>
                    <dd className="font-[570] text-[#171c42]">Chennai</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Business type</dt>
                    <dd className="font-[570] text-[#171c42]">Design studio</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Outreach status</dt>
                    <dd className="font-[570] text-[#171c42]">New</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Suppression check</dt>
                    <dd className="font-[570] text-[#171c42]">Eligible</dd>
                  </div>
                </dl>
              </div>
              <span className="text-[0.78rem] text-[#555e78] mt-2 block">Sample data</span>
            </figure>
          </section>

          {/* ========================================================= */}
          {/* FEATURE SPREAD 2: AI COPYWRITING                          */}
          {/* ========================================================= */}
          <section id="tour-copywriting" className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-20 py-14 border-b border-[#dedff0] scroll-mt-20">
            <figure className="lg:order-first order-last p-6 sm:p-10 rounded-2xl bg-gradient-to-br from-[#e3defc] to-[#f5edff] overflow-hidden">
              <figcaption className="text-xs uppercase tracking-[0.08em] font-bold text-[#4d52a5] mb-2">
                Waiting for review
              </figcaption>
              <div className="sample-card rounded-xl border border-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e9e9f2] pb-3 font-[650] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#8664dc]" />
                  <span>Draft for Mira</span>
                </div>
                <dl className="divide-y divide-[#e9e9f2] text-xs sm:text-sm">
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Business note</dt>
                    <dd className="font-[570] text-[#171c42]">Interior studio launching a gallery</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Subject</dt>
                    <dd className="font-[570] text-[#171c42]">A thought on your new gallery</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Opening</dt>
                    <dd className="font-[570] text-[#171c42]">Mira, your new interiors gallery caught my eye.</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Call to action</dt>
                    <dd className="font-[570] text-[#171c42]">Would a short walkthrough help?</dd>
                  </div>
                </dl>
              </div>
              <span className="text-[0.78rem] text-[#555e78] mt-2 block">Sample data</span>
            </figure>

            <div>
              <small className="text-[#4d52a5] tracking-[0.1em] text-[0.8rem] font-[750]">AI COPYWRITING</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] my-3">
                Give the first line a reason.
              </h2>
              <p className="text-[#545b75] text-base leading-relaxed max-w-[53ch] mb-6">
                Use one concrete detail from a lead’s business to write a relevant introduction. The operator can inspect the wording before it reaches the recipient.
              </p>
              <Link
                href="/automations/flow-ai-sheets-outreach/builder"
                className="inline-block px-5 py-2.5 rounded-[9px] bg-white border border-[#d4d6e8] hover:bg-slate-50 text-sm font-[620] text-[#171c42] transition-colors"
              >
                Explore ai copywriting
              </Link>
            </div>
          </section>

          {/* ========================================================= */}
          {/* FEATURE SPREAD 3: REPLY INBOX                             */}
          {/* ========================================================= */}
          <section id="tour-inbox" className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-20 py-14 border-b border-[#dedff0] scroll-mt-20">
            <div>
              <small className="text-[#4d52a5] tracking-[0.1em] text-[0.8rem] font-[750]">REPLY INBOX</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] my-3">
                Let the reply decide what happens next.
              </h2>
              <p className="text-[#545b75] text-base leading-relaxed max-w-[53ch] mb-6">
                When a recipient responds, pause the sequence and give the conversation to a person. Reply labels help the team choose its next action.
              </p>
              <Link
                href="/automations/flow-ai-sheets-outreach/builder"
                className="inline-block px-5 py-2.5 rounded-[9px] bg-white border border-[#d4d6e8] hover:bg-slate-50 text-sm font-[620] text-[#171c42] transition-colors"
              >
                Explore reply inbox
              </Link>
            </div>

            <figure className="p-6 sm:p-10 rounded-2xl bg-gradient-to-br from-[#d9f1eb] to-[#e8f9f2] overflow-hidden">
              <figcaption className="text-xs uppercase tracking-[0.08em] font-bold text-[#4d52a5] mb-2">
                Reply preview
              </figcaption>
              <div className="sample-card rounded-xl border border-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e9e9f2] pb-3 font-[650] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#15975b]" />
                  <span>Meeting requested</span>
                </div>
                <dl className="divide-y divide-[#e9e9f2] text-xs sm:text-sm">
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">From</dt>
                    <dd className="font-[570] text-[#171c42]">Mira · Studio North</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Reply</dt>
                    <dd className="font-[570] text-[#171c42]">Can we walk through it on Thursday?</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Sequence</dt>
                    <dd className="font-[570] text-[#171c42]">Follow-ups stopped</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Next action</dt>
                    <dd className="font-[570] text-[#171c42]">Confirm a meeting time</dd>
                  </div>
                </dl>
              </div>
              <span className="text-[0.78rem] text-[#555e78] mt-2 block">Sample data</span>
            </figure>
          </section>

          {/* ========================================================= */}
          {/* FEATURE SPREAD 4: ANALYTICS                               */}
          {/* ========================================================= */}
          <section id="tour-analytics" className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-20 py-14 border-b border-[#dedff0] scroll-mt-20">
            <figure className="lg:order-first order-last p-6 sm:p-10 rounded-2xl bg-gradient-to-br from-[#dde1ff] to-[#f0eeff] overflow-hidden">
              <figcaption className="text-xs uppercase tracking-[0.08em] font-bold text-[#4d52a5] mb-2">
                Illustrative report
              </figcaption>
              <div className="sample-card rounded-xl border border-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e9e9f2] pb-3 font-[650] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3449ef]" />
                  <span>Studio introduction</span>
                </div>
                <dl className="divide-y divide-[#e9e9f2] text-xs sm:text-sm">
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Leads in segment</dt>
                    <dd className="font-[570] text-[#171c42]">120</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Sends accepted</dt>
                    <dd className="font-[570] text-[#171c42]">96</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Drafts waiting</dt>
                    <dd className="font-[570] text-[#171c42]">24</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Replies received</dt>
                    <dd className="font-[570] text-[#171c42]">12</dd>
                  </div>
                </dl>
              </div>
              <span className="text-[0.78rem] text-[#555e78] mt-2 block">Sample data</span>
            </figure>

            <div>
              <small className="text-[#4d52a5] tracking-[0.1em] text-[0.8rem] font-[750]">ANALYTICS</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] my-3">
                See where a campaign needs attention.
              </h2>
              <p className="text-[#545b75] text-base leading-relaxed max-w-[53ch] mb-6">
                Read sending activity alongside replies. Start with the queue, check delivery events, then look at which messages led to a conversation.
              </p>
              <Link
                href="/analytics"
                className="inline-block px-5 py-2.5 rounded-[9px] bg-white border border-[#d4d6e8] hover:bg-slate-50 text-sm font-[620] text-[#171c42] transition-colors"
              >
                Explore analytics
              </Link>
            </div>
          </section>

          {/* ========================================================= */}
          {/* FEATURE SPREAD 5: PLAYBOOKS                               */}
          {/* ========================================================= */}
          <section id="tour-playbooks" className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 lg:gap-20 py-14 border-b border-[#dedff0] scroll-mt-20">
            <div>
              <small className="text-[#4d52a5] tracking-[0.1em] text-[0.8rem] font-[750]">PLAYBOOKS</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] my-3">
                Start with a repeatable campaign.
              </h2>
              <p className="text-[#545b75] text-base leading-relaxed max-w-[53ch] mb-6">
                Choose an outreach pattern that fits your audience, then adjust the fields, message, and timing to suit the offer.
              </p>
              <Link
                href="/templates"
                className="inline-block px-5 py-2.5 rounded-[9px] bg-white border border-[#d4d6e8] hover:bg-slate-50 text-sm font-[620] text-[#171c42] transition-colors"
              >
                Explore playbooks
              </Link>
            </div>

            <figure className="p-6 sm:p-10 rounded-2xl bg-gradient-to-br from-[#eaddce] to-[#fbf1e8] overflow-hidden">
              <figcaption className="text-xs uppercase tracking-[0.08em] font-bold text-[#4d52a5] mb-2">
                Agency playbook
              </figcaption>
              <div className="sample-card rounded-xl border border-white p-4">
                <div className="flex items-center gap-2 border-b border-[#e9e9f2] pb-3 font-[650] text-sm">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#3449ef]" />
                  <span>New portfolio launch</span>
                </div>
                <dl className="divide-y divide-[#e9e9f2] text-xs sm:text-sm">
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Audience</dt>
                    <dd className="font-[570] text-[#171c42]">Past project enquiries</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Message</dt>
                    <dd className="font-[570] text-[#171c42]">Share one relevant case study</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Review</dt>
                    <dd className="font-[570] text-[#171c42]">Check the project match</dd>
                  </div>
                  <div className="grid grid-cols-[0.9fr_1.2fr] gap-3 py-2.5">
                    <dt className="text-[#555e78]">Follow-up</dt>
                    <dd className="font-[570] text-[#171c42]">Stop on reply or opt-out</dd>
                  </div>
                </dl>
              </div>
              <span className="text-[0.78rem] text-[#555e78] mt-2 block">Sample data</span>
            </figure>
          </section>

          {/* ========================================================= */}
          {/* PRICING PREVIEW                                           */}
          {/* ========================================================= */}
          <header id="pricing" className="mt-20 mb-6">
            <small className="text-[#5155af] tracking-[0.12em] text-[0.75rem] font-[750]">PLAN PREVIEW</small>
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-[590] tracking-[-0.06em] leading-tight text-[#171c42] mt-2 mb-2">
              Find your starting point.
            </h2>
            <p className="text-[#545b75] text-base">Illustrative monthly pricing in INR. Final prices and inclusions are pending confirmation.</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-20">
            <Link
              href="/login?returnTo=/dashboard"
              className="p-6 rounded-2xl bg-white border border-[#dedff0] hover:border-[#3449ef] hover:bg-[#f7f7ff] transition-all group block shadow-xs"
            >
              <small className="text-[0.8rem] tracking-[0.1em] font-bold text-[#4d52a5] uppercase">Starter</small>
              <strong className="block text-3xl sm:text-4xl font-bold tracking-[-0.05em] text-[#171c42] my-2">
                ₹999
              </strong>
              <span className="text-sm text-[#545b75]">For individual campaigns</span>
            </Link>

            <Link
              href="/login?returnTo=/dashboard"
              className="p-6 rounded-2xl bg-white border-2 border-[#3449ef] hover:bg-[#f7f7ff] transition-all group block shadow-md"
            >
              <small className="text-[0.8rem] tracking-[0.1em] font-bold text-[#3449ef] uppercase">Growth</small>
              <strong className="block text-3xl sm:text-4xl font-bold tracking-[-0.05em] text-[#171c42] my-2">
                ₹2,499
              </strong>
              <span className="text-sm text-[#545b75]">For repeatable AI outreach</span>
            </Link>

            <Link
              href="/login?returnTo=/dashboard"
              className="p-6 rounded-2xl bg-white border border-[#dedff0] hover:border-[#3449ef] hover:bg-[#f7f7ff] transition-all group block shadow-xs"
            >
              <small className="text-[0.8rem] tracking-[0.1em] font-bold text-[#4d52a5] uppercase">Scale</small>
              <strong className="block text-3xl sm:text-4xl font-bold tracking-[-0.05em] text-[#171c42] my-2">
                Custom
              </strong>
              <span className="text-sm text-[#545b75]">For higher-volume teams</span>
            </Link>
          </div>

          {/* ========================================================= */}
          {/* QUESTIONS & FAQ ACCORDION                                 */}
          {/* ========================================================= */}
          <header className="mt-16 mb-6">
            <small className="text-[#5155af] tracking-[0.12em] text-[0.75rem] font-[750]">QUESTIONS</small>
            <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.06em] leading-tight text-[#171c42] mt-2 mb-2">
              Before your first campaign.
            </h2>
          </header>

          <div className="divide-y divide-[#dedff0] mb-20 max-w-4xl">
            <details className="py-4 cursor-pointer group">
              <summary className="font-[630] text-base text-[#171c42] list-none flex items-center justify-between">
                <span>Can I try the workflow here?</span>
                <span className="text-xs text-[#545b75] group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="text-sm text-[#545b75] mt-2 leading-relaxed">
                Select Run demo in the Workflow studio above. It uses a sample contact and shows the order of execution.
              </p>
            </details>

            <details className="py-4 cursor-pointer group">
              <summary className="font-[630] text-base text-[#171c42] list-none flex items-center justify-between">
                <span>Where do I connect my Google Sheet?</span>
                <span className="text-xs text-[#545b75] group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="text-sm text-[#545b75] mt-2 leading-relaxed">
                Launch Bluewave and select Sheet Leads in the workflow builder. The quick-start guide walks through mapping headers and sending a test.
              </p>
            </details>

            <details className="py-4 cursor-pointer group">
              <summary className="font-[630] text-base text-[#171c42] list-none flex items-center justify-between">
                <span>Can someone check each email first?</span>
                <span className="text-xs text-[#545b75] group-open:rotate-180 transition-transform">▼</span>
              </summary>
              <p className="text-sm text-[#545b75] mt-2 leading-relaxed">
                Choose Review Mode to hold drafts in the Waiting queue until an operator approves them.
              </p>
            </details>
          </div>

          {/* ========================================================= */}
          {/* BOTTOM GET STARTED BANNER                                 */}
          {/* ========================================================= */}
          <section className="flex flex-col sm:flex-row items-center justify-between gap-6 p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-[#2b3fc7] to-[#1d2b8e] text-white shadow-2xl my-16">
            <div>
              <small className="text-indigo-200 tracking-[0.12em] text-[0.75rem] font-[750]">GET STARTED</small>
              <h2 className="text-3xl sm:text-4xl font-[590] tracking-[-0.05em] text-white mt-2">
                Build your first workflow.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login?returnTo=/dashboard"
                className="rounded-[9px] px-6 py-3 bg-[#3449ef] hover:bg-[#253fe1] text-white font-[620] text-[0.94rem] shadow-lg shadow-black/20 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                Get Started
              </Link>
              <Link
                href="/login?returnTo=/dashboard"
                className="rounded-[9px] px-5 py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-[620] text-[0.94rem] transition-colors"
              >
                Quick-start guide
              </Link>
            </div>
          </section>
        </main>

        {/* ========================================================= */}
        {/* FOOTER                                                    */}
        {/* ========================================================= */}
        <footer className="flex flex-col sm:flex-row items-center justify-between py-10 border-t border-[#dedff0] gap-6 text-xs text-[#545b75]">
          <Link href="/" className="flex items-center gap-2 group">
            <img
              src="/bluewave-logo.png"
              alt="Bluewave"
              className="h-7 object-contain group-hover:scale-105 transition-transform"
            />
          </Link>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-x-5 gap-y-2">
            <a href="#tour-audience" className="hover:text-[#3449ef]">Platform</a>
            <a href="#demo" className="hover:text-[#3449ef]">Workflows</a>
            <a href="#tour-playbooks" className="hover:text-[#3449ef]">Campaigns</a>
            <a href="#integrations" className="hover:text-[#3449ef]">Integrations</a>
            <a href="#pricing" className="hover:text-[#3449ef]">Pricing</a>
            <Link href="/login?returnTo=/dashboard" className="hover:text-[#3449ef]">Quick start</Link>
            <Link href="/audience" className="hover:text-[#3449ef]">Audience</Link>
            <Link href="/analytics" className="hover:text-[#3449ef]">Analytics</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
