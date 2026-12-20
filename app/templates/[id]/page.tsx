'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft,
  Edit3,
  Smartphone,
  Monitor,
  Send,
  Copy,
  Check,
  Maximize2,
  ExternalLink,
  Sparkles,
  Share2,
  Download,
  Eye,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '@/packages/email/template-library';

export default function TemplateFullPageView({ params }: { params?: { id?: string } }) {
  const router = useRouter();
  const routeParams = useParams();
  const templateId = (params?.id || (routeParams?.id as string) || 'tmpl-promo-bluewave-exclusive');

  const [template, setTemplate] = useState<any>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [deviceView, setDeviceView] = useState<'desktop' | 'mobile' | 'wide'>('desktop');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('explorewithharizz@gmail.com');
  const [sendingTest, setSendingTest] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  useEffect(() => {
    async function loadTemplate() {
      if (!templateId) return;
      try {
        // 1. Check local storage first for user's latest edited draft
        let localHtml = '';
        let localName = '';
        if (typeof window !== 'undefined') {
          const cached = localStorage.getItem(`bluewave_tpl_${templateId}`);
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              if (parsed?.html && typeof parsed.html === 'string') localHtml = parsed.html;
              if (parsed?.subjectTitle && typeof parsed.subjectTitle === 'string') localName = parsed.subjectTitle;
            } catch (_) {}
          }
        }

        // 2. Fetch from API
        const res = await fetch(`/api/templates/${templateId}`);
        const json = await res.json().catch(() => ({}));

        if (json?.success && json?.data) {
          const t = json.data;
          setTemplate({
            ...t,
            name: localName || t.name || 'Bluewave Template',
          });
          setHtmlContent(localHtml || (typeof t.html_content === 'string' ? t.html_content : ''));
        } else {
          // Fallback to starter templates
          const fallback = STARTER_TEMPLATES.find((t) => t.id === templateId) || STARTER_TEMPLATES[0];
          setTemplate({
            ...fallback,
            name: localName || fallback.name || 'Bluewave Template',
          });
          setHtmlContent(localHtml || (typeof fallback.html_content === 'string' ? fallback.html_content : ''));
        }
      } catch (err) {
        console.error('Failed to load template:', err);
        const fallback = STARTER_TEMPLATES.find((t) => t.id === templateId) || STARTER_TEMPLATES[0];
        setTemplate(fallback);
        setHtmlContent(typeof fallback.html_content === 'string' ? fallback.html_content : '');
      } finally {
        setLoading(false);
      }
    }

    loadTemplate();
  }, [templateId]);

  // Auto-resize iframe to content height to avoid double scrollbars
  const handleIframeLoad = () => {
    try {
      const cw = iframeRef.current?.contentWindow;
      if (!cw || !cw.document) return;
      const doc = cw.document;
      const body = doc.body;
      const html = doc.documentElement;
      if (!body || !html) return;
      const height = Math.max(
        body.scrollHeight || 0,
        body.offsetHeight || 0,
        html.clientHeight || 0,
        html.scrollHeight || 0,
        html.offsetHeight || 0
      );
      if (height > 0 && iframeRef.current) {
        iframeRef.current.style.height = `${height + 60}px`;
      }
    } catch (e) {
      console.warn('Iframe auto-height warning:', e);
    }
  };

  const handleCopyHtml = () => {
    if (!htmlContent) return;
    navigator.clipboard.writeText(htmlContent);
    setCopied(true);
    showToast('✓ Full HTML code copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleSendTest = async () => {
    if (!testEmail || !testEmail.includes('@')) {
      alert('Please enter a valid test email address.');
      return;
    }
    setSendingTest(true);
    try {
      const res = await fetch('/api/settings/email-provider/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient: testEmail,
          customHtml: htmlContent,
          customSubject: `[Preview] ${template?.name || 'Bluewave Email'}`,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`✓ Test email delivered to ${testEmail}!`);
        setTestModalOpen(false);
      } else {
        alert(`Send failed: ${data.error || 'Check sender configuration'}`);
      }
    } catch (err: any) {
      alert(`Send error: ${err.message}`);
    } finally {
      setSendingTest(false);
    }
  };

  if (loading) {
    return (
      <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-100 text-slate-600 gap-3">
        <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="text-xs font-bold tracking-wider uppercase">Loading Full Page View...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#edf3fc] flex flex-col antialiased">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold z-50 animate-bounce flex items-center gap-2 border border-slate-700">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TOP STICKY TOOLBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-xs">
        {/* Left: Back & Title */}
        <div className="flex items-center gap-3">
          <Link
            href="/templates"
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors"
            title="Back to Template Library"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-extrabold text-navy truncate max-w-[200px] sm:max-w-md">
                {template?.name || 'Email Template'}
              </h1>
              <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                Full Page View
              </span>
            </div>
            <p className="text-[11px] text-mutedText hidden sm:block">
              100% Full Template Preview &bull; Responsive Layout &bull; {template?.category || 'Promotional'}
            </p>
          </div>
        </div>

        {/* Center: Device View Switcher */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => setDeviceView('desktop')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              deviceView === 'desktop'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Standard Desktop Email Width (640px)"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Desktop (640px)</span>
          </button>
          <button
            type="button"
            onClick={() => setDeviceView('wide')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              deviceView === 'wide'
                ? 'bg-white text-blue-600 shadow-xs ring-1 ring-blue-500/20'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Spacious Full Screen Width (880px)"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Full Wide (880px)</span>
          </button>
          <button
            type="button"
            onClick={() => setDeviceView('mobile')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              deviceView === 'mobile'
                ? 'bg-white text-blue-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            title="Mobile Screen Width (375px)"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mobile (375px)</span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyHtml}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Copy Raw HTML"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{copied ? 'Copied' : 'Copy HTML'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTestModalOpen(true)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Send className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden md:inline">Send Test</span>
          </button>

          <Link
            href={`/templates/${templateId}/edit`}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md shadow-blue-600/20 transition-all hover:scale-105 active:scale-95"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit in Builder</span>
          </Link>
        </div>
      </header>

      {/* FULL PAGE TEMPLATE CONTAINER */}
      <main className="flex-1 w-full flex justify-center items-start py-6 sm:py-10 px-2 sm:px-6">
        <div
          className={`transition-all duration-300 w-full ${
            deviceView === 'mobile'
              ? 'max-w-[375px] shadow-2xl rounded-3xl overflow-hidden border border-slate-300 bg-white'
              : deviceView === 'wide'
              ? 'max-w-[880px] shadow-lg rounded-2xl bg-white overflow-hidden'
              : 'max-w-[640px] shadow-md rounded-2xl bg-white overflow-hidden'
          }`}
          style={{ minHeight: '1200px' }}
        >
          {htmlContent && typeof htmlContent === 'string' ? (
            <iframe
              ref={iframeRef}
              title={template?.name || 'Full Page Email Template'}
              srcDoc={(typeof htmlContent === 'string' ? htmlContent : '').replace(/\{\{first_name\}\}/g, 'Sarah')}
              onLoad={handleIframeLoad}
              className="w-full border-0 block"
              style={{
                minHeight: '1400px',
                width: '100%',
              }}
            />
          ) : (
            <div className="p-16 text-center text-slate-400 text-xs">
              Loading template content...
            </div>
          )}
        </div>
      </main>

      {/* FLOATING ACTION BAR: DIRECT JUMP TO VISUAL BUILDER */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 text-white px-5 py-3 rounded-full shadow-2xl border border-slate-700 backdrop-blur-md flex items-center gap-4 text-xs font-bold">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>Viewing Full Template</span>
        </div>
        <div className="h-4 w-px bg-slate-700"></div>
        <Link
          href={`/templates/${templateId}/edit`}
          className="text-sky-400 hover:text-sky-300 flex items-center gap-1 hover:underline"
        >
          <span>Click here to Edit in Visual Builder</span>
          <ArrowLeft className="w-3 h-3 rotate-180" />
        </Link>
      </div>

      {/* SEND TEST EMAIL MODAL */}
      {testModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-2xs z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-navy font-black text-sm">
                <Send className="w-4 h-4 text-blue-600" />
                <span>Send Test Email</span>
              </div>
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center font-bold text-xs"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Send a live test copy of this template to your inbox to check rendering across email clients.
            </p>

            <div>
              <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider block mb-1">
                Recipient Email Address
              </label>
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSendTest}
                disabled={sendingTest}
                className="px-5 py-2 rounded-xl text-xs font-extrabold bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 shadow-md shadow-blue-600/20 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sendingTest ? 'Sending...' : 'Send Live Test'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
