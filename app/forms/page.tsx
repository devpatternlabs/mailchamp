'use client';

import React, { useState } from 'react';
import { FileCode2, Copy, Check, Send, Sparkles, ShieldCheck } from 'lucide-react';

export default function SignupFormsPage() {
  const [title, setTitle] = useState('Subscribe to the Bluewave Digest');
  const [subtitle, setSubtitle] = useState('Get weekly insights on customer journeys, growth, and deliverability.');
  const [buttonText, setButtonText] = useState('Join Newsletter');
  const [tag, setTag] = useState('Website Opt-in');
  const [copied, setCopied] = useState(false);

  // Test Submission Form State
  const [testEmail, setTestEmail] = useState('');
  const [testName, setTestName] = useState('');
  const [testConsent, setTestConsent] = useState(false);
  const [testResponse, setTestResponse] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const embedCode = `<!-- Bluewave Opt-In Form Embed -->
<form action="http://localhost:3000/api/forms/1/subscribe" method="POST" style="max-width:400px;font-family:sans-serif;padding:24px;border:1px solid #e5ebf4;border-radius:16px;background:#ffffff;">
  <h3 style="margin:0 0 8px;font-size:18px;color:#071c44;">${title}</h3>
  <p style="margin:0 0 16px;font-size:13px;color:#667895;">${subtitle}</p>
  <input type="text" name="first_name" placeholder="First Name" style="width:100%;padding:10px 12px;margin-bottom:10px;border:1px solid #dce5f3;border-radius:8px;box-sizing:border-box;" />
  <input type="email" name="email" required placeholder="Enter your email" style="width:100%;padding:10px 12px;margin-bottom:12px;border:1px solid #dce5f3;border-radius:8px;box-sizing:border-box;" />
  <label style="font-size:11px;color:#667895;display:flex;gap:8px;margin-bottom:16px;">
    <input type="checkbox" name="consent" required /> I consent to receiving marketing broadcasts.
  </label>
  <button type="submit" style="width:100%;padding:12px;background:#155dfc;color:#fff;border:none;border-radius:8px;font-weight:bold;cursor:pointer;">
    ${buttonText}
  </button>
</form>`;

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleTestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testConsent) {
      alert('Consent check is required');
      return;
    }

    setSubmitting(true);
    setTestResponse(null);
    try {
      const res = await fetch('/api/forms/1/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          first_name: testName,
          tag,
          consent: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setTestResponse(`Success: ${data.message}`);
        setTestEmail('');
        setTestName('');
        setTestConsent(false);
      } else {
        setTestResponse(`Error: ${data.error}`);
      }
    } catch (err: any) {
      setTestResponse(`Network error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Audience Growth</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Opt-In Signup Forms</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Generate embeddable double opt-in signup widgets for your website or landing pages.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form Customizer */}
        <div className="bg-white p-6 rounded-2xl border border-stroke shadow-card space-y-4">
          <h3 className="text-base font-bold text-navy flex items-center gap-2">
            <FileCode2 className="w-4 h-4 text-bluewave-600" />
            <span>Customize Form Attributes</span>
          </h3>

          <div className="space-y-3.5 text-xs">
            <div>
              <label className="font-bold text-navy block mb-1">Form Heading</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs"
              />
            </div>

            <div>
              <label className="font-bold text-navy block mb-1">Subheading / Value Proposition</label>
              <textarea
                rows={2}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-navy block mb-1">Button Text</label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs"
                />
              </div>
              <div>
                <label className="font-bold text-navy block mb-1">Assign Tag to Signups</label>
                <input
                  type="text"
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-stroke space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-navy">HTML Embed Code</span>
              <button
                type="button"
                onClick={copyEmbedCode}
                className="flex items-center gap-1.5 text-xs font-bold text-bluewave-600 hover:text-bluewave-700"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Code'}</span>
              </button>
            </div>
            <textarea
              readOnly
              rows={4}
              value={embedCode}
              className="w-full font-mono text-[11px] p-3 bg-slate-900 text-slate-200 rounded-xl"
            ></textarea>
          </div>
        </div>

        {/* Live Interactive Form Preview & Test Submission */}
        <div className="bg-[#f4f7fb] p-8 rounded-2xl border border-stroke flex flex-col items-center justify-center">
          <div className="w-full max-w-sm bg-white p-7 rounded-2xl border border-stroke shadow-elevated space-y-4">
            <div>
              <h3 className="text-lg font-black text-navy">{title}</h3>
              <p className="text-xs text-mutedText mt-1 leading-relaxed">{subtitle}</p>
            </div>

            <form onSubmit={handleTestSubmit} className="space-y-3 text-xs">
              <div>
                <input
                  type="text"
                  placeholder="First name (optional)"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-3.5 py-2 text-xs"
                />
              </div>

              <div>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-3.5 py-2 text-xs"
                />
              </div>

              <label className="flex items-start gap-2 cursor-pointer text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  required
                  checked={testConsent}
                  onChange={(e) => setTestConsent(e.target.checked)}
                  className="mt-0.5 rounded text-bluewave-600"
                />
                <span>I agree to receive news and updates with double opt-in verification.</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white font-bold rounded-xl text-xs shadow-md shadow-bluewave-600/20 transition-all flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : buttonText}</span>
              </button>
            </form>

            {testResponse && (
              <div
                className={`p-3 rounded-xl text-xs font-semibold ${
                  testResponse.startsWith('Success')
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border border-rose-200 text-rose-800'
                }`}
              >
                {testResponse}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
