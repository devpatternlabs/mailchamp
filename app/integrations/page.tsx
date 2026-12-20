'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function IntegrationsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [emailProvider, setEmailProvider] = useState<any>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/settings/email-provider').then((r) => r.json()).catch(() => null),
      fetch('/api/auth/me').then((r) => r.json()).catch(() => null),
    ])
      .then(([provData, authData]) => {
        if (provData?.success && provData.provider) {
          setEmailProvider(provData.provider);
        }
        if (authData?.user?.email || authData?.email) {
          setUserEmail(authData.user?.email || authData.email);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const isGmailConnected = Boolean(
    emailProvider?.provider_type === 'gmail_oauth' ||
    emailProvider?.provider_type === 'gmail' ||
    emailProvider?.is_active
  );

  const activeCount = isGmailConnected ? 1 : 0;

  return (
    <div className="flex flex-col w-full p-6 sm:p-8 space-y-8">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-on-surface text-surface px-5 py-3 rounded-xl shadow-lg text-xs font-semibold z-50 animate-bounce">
          ✦ {toastMsg}
        </div>
      )}

      {/* Top Intro Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col max-w-2xl">
          <div className="flex items-center space-x-2 mb-1.5">
            <span className="px-3 py-1 bg-primary-container text-on-primary-container rounded-full text-[11px] uppercase tracking-wider font-bold">
              Ecosystem Hub
            </span>
            <span className="text-xs text-on-surface-variant font-medium">
              {loading ? 'Checking connectors...' : `${activeCount} active connector${activeCount === 1 ? '' : 's'}`}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-on-surface tracking-tight">
            Integrations Directory
          </h1>
          <p className="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
            Connect your workspace accounts. Synchronize Google Sheets, configure Gmail OAuth 2.0, and manage your outbound delivery channels.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            href="/settings/email-provider"
            className="px-4 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-all shadow-md flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-[18px]">settings</span>
            <span>Configure Email Provider</span>
          </Link>
          <a
            href="https://developers.google.com/gmail/api"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 bg-surface-container text-on-surface rounded-xl text-xs font-bold hover:bg-surface-container-high transition-all flex items-center space-x-2"
          >
            <span className="material-symbols-outlined text-[18px]">terminal</span>
            <span>API Docs</span>
          </a>
        </div>
      </div>

      {/* Filter Category Tabs */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Apps' },
          { id: 'email', label: 'Email & OAuth' },
          { id: 'sheets', label: 'Spreadsheets' },
          { id: 'crm', label: 'CRM & Billing' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setSelectedCategory(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              selectedCategory === tab.id
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Core Workspace Integrations */}
      <div className="flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-on-surface">Workspace Integrations</h2>
          <span className="text-xs text-on-surface-variant">Real-time workspace status</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Gmail / SMTP Card */}
          {(selectedCategory === 'all' || selectedCategory === 'email') && (
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between transition-all hover:shadow-md group">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary shadow-sm">
                    <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      mail
                    </span>
                  </div>
                  {isGmailConnected ? (
                    <div className="flex items-center space-x-1.5 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full text-xs font-semibold border border-emerald-200">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Connected</span>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-1.5 bg-surface-container text-on-surface-variant px-2.5 py-1 rounded-full text-xs font-semibold">
                      <span>Not Connected</span>
                    </div>
                  )}
                </div>
                <h3 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                  Gmail &amp; SMTP Relay
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Send automated campaigns and AI-personalized outreach directly from your authorized Gmail or custom SMTP server.
                </p>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low -mx-6 -mb-6 p-6 rounded-b-xl flex items-center justify-between border-t border-surface-container-high/60">
                <div className="flex flex-col">
                  <span className="text-[11px] text-on-surface-variant">Sender Account</span>
                  <span className="text-xs font-bold text-on-surface truncate max-w-[160px]">
                    {isGmailConnected ? (emailProvider?.sender_email || userEmail || 'Active') : 'Disconnected'}
                  </span>
                </div>
                <Link
                  href="/settings/email-provider"
                  className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold hover:bg-primary-container transition-all"
                >
                  {isGmailConnected ? 'Manage' : 'Connect'}
                </Link>
              </div>
            </div>
          )}

          {/* Google Sheets Card */}
          {(selectedCategory === 'all' || selectedCategory === 'sheets') && (
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between transition-all hover:shadow-md group">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-emerald-600 shadow-sm">
                    <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      table_chart
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 bg-surface-container text-on-surface-variant px-2.5 py-1 rounded-full text-xs font-semibold">
                    <span>Per-Flow URL</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                  Google Sheets Sync
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Connect your own Google Spreadsheet URL to import leads, map columns dynamically, and track SENT status.
                </p>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low -mx-6 -mb-6 p-6 rounded-b-xl flex items-center justify-between border-t border-surface-container-high/60">
                <div className="flex flex-col">
                  <span className="text-[11px] text-on-surface-variant">Configuration</span>
                  <span className="text-xs font-bold text-on-surface">Ready for your URL</span>
                </div>
                <Link
                  href="/automations/google-sheets"
                  className="px-4 py-2 bg-primary-container text-on-primary-container rounded-xl text-xs font-bold hover:bg-primary hover:text-on-primary transition-all"
                >
                  Open Flow
                </Link>
              </div>
            </div>
          )}

          {/* Google OAuth 2.0 Card */}
          {(selectedCategory === 'all' || selectedCategory === 'email') && (
            <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between transition-all hover:shadow-md group">
              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-blue-600 shadow-sm">
                    <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      verified_user
                    </span>
                  </div>
                  <div className="flex items-center space-x-1.5 bg-surface-container text-on-surface-variant px-2.5 py-1 rounded-full text-xs font-semibold">
                    <span>OAuth 2.0</span>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-on-surface group-hover:text-primary transition-colors">
                  Google Workspace Auth
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                  Authorize Bluewave via Google OAuth 2.0 with minimum required permissions for Gmail sending and Sheets access.
                </p>
              </div>
              <div className="mt-6 pt-4 bg-surface-container-low -mx-6 -mb-6 p-6 rounded-b-xl flex items-center justify-between border-t border-surface-container-high/60">
                <div className="flex flex-col">
                  <span className="text-[11px] text-on-surface-variant">Status</span>
                  <span className="text-xs font-bold text-on-surface">
                    {isGmailConnected ? 'Authorized' : 'Not Connected'}
                  </span>
                </div>
                <a
                  href="/api/auth/google?prompt=select_account&returnTo=/integrations"
                  className="px-4 py-2 bg-primary-container text-on-primary-container rounded-xl text-xs font-bold hover:bg-primary hover:text-on-primary transition-all"
                >
                  Authorize
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Third-Party Connectors (Unconnected / Not Configured) */}
      {(selectedCategory === 'all' || selectedCategory === 'crm') && (
        <div className="flex flex-col space-y-4 pt-2">
          <div>
            <h2 className="text-xl font-bold text-on-surface">External CRM &amp; Billing Connectors</h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Optional third-party connectors. None of these are connected until you configure API credentials.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                name: 'Stripe Billing',
                icon: 'payments',
                desc: 'Webhook event listening for subscription upgrades, invoice failures, and renewals.',
                status: 'Billing Not Configured',
              },
              {
                name: 'Salesforce CRM',
                icon: 'cloud',
                desc: 'Bi-directional lead scoring, contact sync, and automated deal pipeline triggers.',
                status: 'Not Connected',
              },
              {
                name: 'Shopify Storefront',
                icon: 'shopping_bag',
                desc: 'Real-time order synchronization, customer tagging, and abandoned cart automations.',
                status: 'Not Connected',
              },
            ].map((ext) => (
              <div
                key={ext.name}
                className="bg-surface-container-lowest p-6 rounded-xl shadow-sm border border-surface-container-high/60 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-on-surface-variant shadow-sm">
                      <span className="material-symbols-outlined text-[28px]">{ext.icon}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-surface-container text-on-surface-variant">
                      {ext.status}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-on-surface">{ext.name}</h3>
                  <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">{ext.desc}</p>
                </div>
                <div className="mt-6 pt-4 flex items-center justify-between border-t border-surface-container-high/40">
                  <span className="text-xs text-on-surface-variant">0 synced events</span>
                  <button
                    onClick={() => showToast(`${ext.name} requires API key configuration in environment settings.`)}
                    className="px-4 py-2 bg-surface-container text-on-surface rounded-xl text-xs font-bold hover:bg-surface-container-high transition-all"
                  >
                    Configure
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
