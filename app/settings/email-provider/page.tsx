'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Server,
  Zap,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Send,
  Lock,
  Globe,
  Radio,
  ExternalLink,
  Eye,
  EyeOff,
  Sparkles,
  Mail,
  HelpCircle,
} from 'lucide-react';

export default function EmailProviderSettingsPage() {
  const [providerType, setProviderType] = useState<'gmail' | 'smtp' | 'resend' | 'ses' | 'sandbox'>('gmail');
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');

  // Gmail Quick Connect State
  const [gmailEmail, setGmailEmail] = useState('');
  const [gmailPassword, setGmailPassword] = useState('');
  const [showGmailPassword, setShowGmailPassword] = useState(false);
  const [isGmailConnecting, setIsGmailConnecting] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [quickTestEmail, setQuickTestEmail] = useState('');
  const [quickTestSending, setQuickTestSending] = useState(false);

  // Custom SMTP Settings
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');

  // Resend Settings
  const [resendApiKey, setResendApiKey] = useState('');

  // SES Settings
  const [sesAccessKey, setSesAccessKey] = useState('');
  const [sesSecretKey, setSesSecretKey] = useState('');
  const [sesRegion, setSesRegion] = useState('us-east-1');

  // UI state
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isOAuthConnected, setIsOAuthConnected] = useState(false);
  const [isProviderActive, setIsProviderActive] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('gmail_connected') === 'success') {
        const connectedEmail = params.get('email') || senderEmail || 'Gmail Account';
        setTestResult({
          success: true,
          message: `✓ 1-Click Gmail Connect (OAuth 2.0) verified successfully for ${connectedEmail}! Campaigns will now deliver via authorized Google OAuth 2.0.`,
        });
      } else if (params.get('error')) {
        setTestResult({
          success: false,
          message: `Google OAuth Error: ${params.get('error')}`,
        });
      }
    }
  }, []);

  useEffect(() => {
    async function loadConfig() {
      try {
        setLoading(true);
        const res = await fetch('/api/settings/email-provider');
        const data = await res.json();
        if (data.success && data.data) {
          const cfg = data.data;
          const isGmailHost = cfg.smtp_host === 'smtp.gmail.com' || cfg.sender_email?.includes('gmail.com');
          const isConnectedFlag = Boolean(cfg.is_connected || cfg.is_oauth || cfg.gmail_oauth_refresh_token || cfg.gmail_oauth_access_token);
          
          setIsOAuthConnected(Boolean(cfg.is_oauth || cfg.gmail_oauth_refresh_token || cfg.gmail_oauth_access_token));
          setIsProviderActive(isConnectedFlag);

          if (cfg.provider_type === 'smtp' && isGmailHost) {
            setProviderType('gmail');
          } else {
            setProviderType(cfg.provider_type && cfg.provider_type !== 'sandbox' ? cfg.provider_type : 'gmail');
          }

          if (cfg.sender_name) setSenderName(cfg.sender_name);
          if (cfg.sender_email) {
            setSenderEmail(cfg.sender_email);
            setGmailEmail(cfg.sender_email);
            setQuickTestEmail(cfg.sender_email);
          }
          if (cfg.smtp_host) setSmtpHost(cfg.smtp_host);
          if (cfg.smtp_port) setSmtpPort(cfg.smtp_port);
          if (typeof cfg.smtp_secure === 'boolean') setSmtpSecure(cfg.smtp_secure);
          if (cfg.smtp_user) {
            setSmtpUser(cfg.smtp_user);
            if (cfg.smtp_user.includes('@')) setGmailEmail(cfg.smtp_user);
          }
          if (cfg.smtp_pass) {
            setSmtpPass(cfg.smtp_pass);
            setGmailPassword(cfg.smtp_pass);
          }
          if (cfg.resend_api_key) setResendApiKey(cfg.resend_api_key);
          if (cfg.ses_access_key) setSesAccessKey(cfg.ses_access_key);
          if (cfg.ses_secret_key) setSesSecretKey(cfg.ses_secret_key);
          if (cfg.ses_region) setSesRegion(cfg.ses_region);
        }
      } catch (e) {
        console.error('Failed to load email provider config:', e);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const getPayload = (overrideType?: string) => {
    const type = overrideType || providerType;
    if (type === 'gmail') {
      return {
        provider_type: 'smtp',
        sender_name: senderName || 'Harish',
        sender_email: gmailEmail.trim(),
        smtp_host: 'smtp.gmail.com',
        smtp_port: 587,
        smtp_secure: false,
        smtp_user: gmailEmail.trim(),
        smtp_pass: gmailPassword.trim(),
        resend_api_key: resendApiKey,
        ses_access_key: sesAccessKey,
        ses_secret_key: sesSecretKey,
        ses_region: sesRegion,
      };
    }

    return {
      provider_type: type,
      sender_name: senderName,
      sender_email: senderEmail,
      smtp_host: smtpHost,
      smtp_port: Number(smtpPort),
      smtp_secure: smtpSecure,
      smtp_user: smtpUser,
      smtp_pass: smtpPass,
      resend_api_key: resendApiKey,
      ses_access_key: sesAccessKey,
      ses_secret_key: sesSecretKey,
      ses_region: sesRegion,
    };
  };

  const handleConnectGmail = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!gmailEmail || !gmailEmail.includes('@')) {
      alert('Please enter a valid Gmail address.');
      return;
    }
    if (!gmailPassword || gmailPassword.trim().length === 0) {
      alert('Please enter your 16-character Google App Password.');
      return;
    }

    setIsGmailConnecting(true);
    setTestResult(null);
    try {
      const payload = getPayload('gmail');

      // 1. Test live connection to Google SMTP
      const testRes = await fetch('/api/settings/email-provider/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const testData = await testRes.json();

      if (!testData.success) {
        setTestResult({
          success: false,
          message: testData.message || testData.error || 'Connection failed.',
        });
        setIsGmailConnecting(false);
        return;
      }

      // 2. Save settings
      const saveRes = await fetch('/api/settings/email-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const saveData = await saveRes.json();

      if (saveRes.ok) {
        setProviderType('gmail');
        setSenderEmail(gmailEmail.trim());
        setSmtpUser(gmailEmail.trim());
        setSmtpPass(gmailPassword.trim());
        setSaveSuccess(true);
        setTestResult({
          success: true,
          message: `✔ Successfully connected to Gmail (${gmailEmail.trim()})! You can now send real campaigns and test emails directly to inboxes.`,
        });
        setTimeout(() => setSaveSuccess(false), 5000);
      } else {
        alert(saveData.error || 'Failed to save settings');
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message });
    } finally {
      setIsGmailConnecting(false);
    }
  };

  const handleSendQuickTest = async () => {
    if (!quickTestEmail || !quickTestEmail.includes('@')) {
      alert('Please enter a valid recipient email for the test.');
      return;
    }
    setQuickTestSending(true);
    try {
      const res = await fetch('/api/campaigns/camp-101/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetEmail: quickTestEmail.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        alert(`✓ Real test email dispatched to ${quickTestEmail.trim()}!\n\nMessage ID: ${data.messageId}\nProvider: ${data.provider}`);
      } else {
        alert('Test Send Failed: ' + data.error);
      }
    } catch (e: any) {
      alert('Error sending test email: ' + e.message);
    } finally {
      setQuickTestSending(false);
    }
  };

  const handleTestConnection = async () => {
    try {
      setTesting(true);
      setTestResult(null);
      const res = await fetch('/api/settings/email-provider/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getPayload()),
      });
      const data = await res.json();
      setTestResult({
        success: data.success,
        message: data.message || (data.success ? 'Connection verified successfully!' : 'Connection check failed.'),
      });
    } catch (e: any) {
      setTestResult({ success: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveSuccess(false);
      const res = await fetch('/api/settings/email-provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(getPayload()),
      });
      const data = await res.json();
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3500);
      } else {
        alert(data.error || 'Failed to save settings');
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const isGmailActive = isOAuthConnected || isProviderActive || (providerType === 'gmail' && (!!gmailPassword || isOAuthConnected || senderEmail.includes('@gmail.com')));

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header */}
      <div className="border-b border-bluewave-100 pb-5">
        <Link href="/settings" className="text-xs font-semibold text-slate-500 hover:text-navy flex items-center gap-1 mb-2">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Settings
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-navy tracking-tight flex items-center gap-2">
              <Server className="w-6 h-6 text-bluewave-600" />
              Email Transport Provider
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Connect your Gmail account or custom SMTP provider to send live broadcast campaigns and real test emails.
            </p>
          </div>
          {isGmailActive ? (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>{isOAuthConnected ? 'Gmail OAuth 2.0 Connected' : 'Gmail Connected & Active'}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>Not Connected</span>
            </div>
          )}
        </div>
      </div>

      {/* Connection Overview Banner */}
      <div className={`p-5 rounded-2xl border transition-all ${
        isGmailActive
          ? 'bg-gradient-to-r from-emerald-50/90 via-teal-50/50 to-white border-emerald-200 shadow-sm'
          : 'bg-amber-50/80 border-amber-200 text-amber-900'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isGmailActive ? 'bg-white text-emerald-600 border border-emerald-200 shadow-sm' : 'bg-white text-amber-600 border border-amber-200 shadow-sm'
            }`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-navy">
                  {isGmailActive ? 'Live Email Transport Active' : 'Email Transport Disconnected'}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isGmailActive ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}>
                  {isGmailActive ? (isOAuthConnected ? 'OAuth 2.0 Direct' : 'Verified Sender') : 'Action Required'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {isGmailActive
                  ? <>Connected Sender: <strong className="text-navy">{senderEmail || gmailEmail}</strong>. All marketing journeys and campaigns will send from this address.</>
                  : 'Connect your Gmail account below to enable high-deliverability broadcast sends.'}
              </p>
            </div>
          </div>

          <a
            href="/api/integrations/gmail/connect?returnTo=/settings/email-provider"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-navy border border-stroke text-xs font-bold shadow-xs transition-all shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-bluewave-600" />
            <span>{isGmailActive ? 'Reconnect / Switch Account' : 'Connect Gmail Account'}</span>
          </a>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>Email provider settings saved successfully!</span>
        </div>
      )}

      {testResult && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
            testResult.success
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {testResult.success ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
          )}
          <span className="leading-relaxed">{testResult.message}</span>
        </div>
      )}

      {/* 1. HERO CARD: CONNECT WITH GMAIL */}
      <div className="bg-gradient-to-br from-white via-[#fbfdff] to-[#f0f6ff] rounded-3xl border-2 border-bluewave-200/80 p-6 sm:p-8 shadow-xl shadow-bluewave-500/5 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-3">
              {/* Official Google G Logo */}
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center p-2.5">
                <svg className="w-full h-full" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-bluewave-600">
                  Recommended One-Click Setup
                </span>
                <h2 className="text-xl font-extrabold text-navy tracking-tight">
                  Connect with Gmail & Google Workspace
                </h2>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
              Send marketing broadcasts and test emails straight through your Google account. Zero SPF/DKIM DNS configuration required — Google handles deliverability and authenticity automatically.
            </p>

            {/* 1-Click OAuth 2.0 Connect Box */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-600 via-bluewave-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm">1-Click Gmail Connect (OAuth 2.0)</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[9px] font-black uppercase tracking-wider">
                    Official API
                  </span>
                </div>
                <p className="text-xs text-blue-100 max-w-lg">
                  Authorize Bluewave to deliver campaigns directly via Google OAuth 2.0 with zero passwords or manual setup.
                </p>
                <div className="text-[10px] text-blue-200 font-mono pt-0.5">
                  Client ID: 238574236888-ulkh8i3aulbm6cj1t45othrrlduoam58.apps.googleusercontent.com
                </div>
              </div>

              <a
                href="/api/integrations/gmail/connect?returnTo=/settings/email-provider"
                className="shrink-0 px-5 py-3 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-extrabold text-xs shadow-md transition-all flex items-center gap-2.5 transform active:scale-95"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Connect via Google OAuth</span>
                <ExternalLink className="w-3.5 h-3.5 text-blue-500" />
              </a>
            </div>

            {/* Quick 3-Step Accordion / Guide */}
            <div className="bg-white/80 rounded-2xl p-4 border border-bluewave-100 text-xs space-y-2.5">
              <div className="flex items-center justify-between cursor-pointer" onClick={() => setShowInstructions(!showInstructions)}>
                <span className="font-bold text-navy flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-bluewave-600" />
                  How to get your 16-letter Google App Password:
                </span>
                <span className="text-bluewave-600 font-semibold text-[11px] hover:underline">
                  {showInstructions ? 'Hide steps' : 'View 3-step guide'}
                </span>
              </div>

              {showInstructions && (
                <div className="pt-2 border-t border-slate-100 space-y-2 text-slate-600 text-[11px] leading-relaxed">
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-bluewave-100 text-bluewave-700 font-bold flex items-center justify-center shrink-0 text-[10px]">1</span>
                    <span>Make sure <strong>2-Step Verification</strong> is ON in your Google Account.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-bluewave-100 text-bluewave-700 font-bold flex items-center justify-center shrink-0 text-[10px]">2</span>
                    <span>Click the blue button below to open Google App Passwords, name it <strong>&quot;Bluewave&quot;</strong>, and click <strong>Create</strong>.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-bluewave-100 text-bluewave-700 font-bold flex items-center justify-center shrink-0 text-[10px]">3</span>
                    <span>Copy the 16-character code Google displays and paste it into the box below.</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0">
            <a
              href="https://myaccount.google.com/apppasswords"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-bluewave-400 text-navy font-bold text-xs shadow-sm hover:shadow transition-all"
            >
              <span>Generate Google App Password</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Connection Form */}
        <div className="mt-6 pt-6 border-t border-bluewave-100 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
              Your Gmail Address
            </label>
            <input
              type="email"
              value={gmailEmail}
              onChange={(e) => setGmailEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full px-3.5 py-2.5 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-bluewave-500/20 focus:border-bluewave-600 text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
              Sender Name
            </label>
            <input
              type="text"
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="e.g. Harish"
              className="w-full px-3.5 py-2.5 text-xs font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-bluewave-500/20 focus:border-bluewave-600 text-navy"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
              16-Letter App Password
            </label>
            <div className="relative">
              <input
                type={showGmailPassword ? 'text' : 'password'}
                value={gmailPassword}
                onChange={(e) => setGmailPassword(e.target.value)}
                placeholder="abcd efgh ijkl mnop"
                className="w-full pl-3.5 pr-10 py-2.5 text-xs font-mono font-medium rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-bluewave-500/20 focus:border-bluewave-600 text-navy"
              />
              <button
                type="button"
                onClick={() => setShowGmailPassword(!showGmailPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-navy"
                title={showGmailPassword ? 'Hide password' : 'Show password'}
              >
                {showGmailPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Connect Action Button */}
        <div className="mt-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            🔒 Credentials are encrypted and stored securely for automated campaign delivery.
          </p>

          <button
            type="button"
            onClick={handleConnectGmail}
            disabled={isGmailConnecting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-bluewave-600 to-sky-500 hover:from-bluewave-700 hover:to-sky-600 text-white font-bold text-xs shadow-md shadow-bluewave-600/20 transition-all disabled:opacity-50"
          >
            <Zap className={`w-3.5 h-3.5 ${isGmailConnecting ? 'animate-spin' : ''}`} />
            <span>{isGmailConnecting ? 'Verifying with Google...' : 'Connect & Verify Gmail Now'}</span>
          </button>
        </div>

        {/* Quick Send Real Test Email Bar */}
        {isGmailActive && (
          <div className="mt-5 p-4 rounded-2xl bg-white border border-emerald-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-navy block">Ready to send real emails!</span>
                <span className="text-[11px] text-slate-500">Dispatched via {gmailEmail}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="email"
                value={quickTestEmail}
                onChange={(e) => setQuickTestEmail(e.target.value)}
                placeholder="target@gmail.com"
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 w-52"
              />
              <button
                type="button"
                onClick={handleSendQuickTest}
                disabled={quickTestSending}
                className="px-4 py-1.5 rounded-lg bg-navy hover:bg-slate-800 text-white font-bold text-xs transition-colors shrink-0 disabled:opacity-50"
              >
                {quickTestSending ? 'Sending...' : 'Send Live Test'}
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* All Available Providers */}
        <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy mb-3">All Supported Email Transports</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { id: 'gmail', title: 'Gmail / Google', desc: 'Direct Google account' },
              { id: 'sandbox', title: 'Local Sandbox', desc: 'Zero config simulation' },
              { id: 'smtp', title: 'Custom SMTP', desc: 'SendGrid, Postmark' },
              { id: 'resend', title: 'Resend API', desc: 'Modern email API' },
              { id: 'ses', title: 'Amazon SES', desc: 'AWS email service' },
            ].map((p) => (
              <label
                key={p.id}
                onClick={() => setProviderType(p.id as any)}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                  providerType === p.id
                    ? 'border-bluewave-600 bg-bluewave-50/50 ring-2 ring-bluewave-600/20'
                    : 'border-slate-200 hover:border-bluewave-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-navy">{p.title}</span>
                    <input
                      type="radio"
                      name="provider_type"
                      checked={providerType === p.id}
                      onChange={() => {}}
                      className="text-bluewave-600 focus:ring-0"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">{p.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Sender Info */}
        <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm">
          <h2 className="text-base font-bold text-navy mb-4">Default Sender Identity</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Default From Name</label>
              <input
                type="text"
                required
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Default From Email</label>
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => {
                  setSenderEmail(e.target.value);
                  setGmailEmail(e.target.value);
                }}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
              />
            </div>
          </div>
        </div>

        {/* Custom SMTP Configuration */}
        {providerType === 'smtp' && (
          <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Server className="w-5 h-5 text-bluewave-600" />
              Custom SMTP Server Parameters
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">SMTP Host</label>
                <input
                  type="text"
                  required
                  placeholder="smtp.example.com or localhost"
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Port</label>
                <input
                  type="number"
                  required
                  placeholder="587, 465, or 1025"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">SMTP Username</label>
                <input
                  type="text"
                  placeholder="Leave blank for local Mailpit"
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">SMTP Password</label>
                <input
                  type="password"
                  placeholder="••••••••••••"
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-2">
              <input
                type="checkbox"
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
                className="rounded text-bluewave-600 focus:ring-0"
              />
              <span className="text-xs font-medium text-slate-700">Use SSL/TLS (port 465)</span>
            </label>
          </div>
        )}

        {/* Resend Configuration */}
        {providerType === 'resend' && (
          <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Zap className="w-5 h-5 text-bluewave-600" />
              Resend API Credentials
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Resend API Key</label>
              <input
                type="password"
                placeholder="re_xxxxxxxxxxxxxx"
                value={resendApiKey}
                onChange={(e) => setResendApiKey(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Found in your Resend Dashboard &rarr; API Keys.
              </span>
            </div>
          </div>
        )}

        {/* SES Configuration */}
        {providerType === 'ses' && (
          <div className="bg-white rounded-2xl border border-bluewave-100 p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-bluewave-600" />
              Amazon SES Credentials
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">AWS Access Key ID</label>
                <input
                  type="text"
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  value={sesAccessKey}
                  onChange={(e) => setSesAccessKey(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">AWS Region</label>
                <input
                  type="text"
                  placeholder="us-east-1"
                  value={sesRegion}
                  onChange={(e) => setSesRegion(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">AWS Secret Access Key</label>
              <input
                type="password"
                placeholder="••••••••••••"
                value={sesSecretKey}
                onChange={(e) => setSesSecretKey(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600 text-navy"
              />
            </div>
          </div>
        )}

        {/* Sandbox Notice */}
        {providerType === 'sandbox' && (
          <div className="bg-bluewave-50 p-5 rounded-2xl border border-bluewave-200 text-xs text-bluewave-900 leading-relaxed">
            <span className="font-bold block text-sm mb-1">Local Sandbox Mode Active</span>
            <p>
              In Sandbox mode, all test sends and campaign broadcasts are simulated with zero external dependencies.
              Messages are recorded with unique provider IDs, logged in the database, and reflected accurately in delivery reports.
            </p>
          </div>
        )}

        {/* Actions bar */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors shadow-sm disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Testing Connection...' : 'Test Connection'}
          </button>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-bluewave-600 text-white font-semibold text-sm hover:bg-bluewave-700 shadow-md shadow-bluewave-600/20 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Provider Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
