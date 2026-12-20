import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Shield, Lock, Eye, FileText, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Bluewave Mail & Marketing Automation',
  description: 'Bluewave Privacy Policy detailing our commitment to user privacy, data protection, and Google API Services User Data Policy compliance.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 flex items-center justify-center font-bold text-white shadow-lg shadow-blue-500/20">
              B
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white group-hover:text-blue-400 transition-colors">
              Bluewave
            </span>
          </Link>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700/60 transition-all"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>
      </header>

      {/* Hero */}
      <div className="border-b border-slate-800/80 bg-gradient-to-b from-blue-950/30 via-slate-900/20 to-transparent py-14">
        <div className="max-w-4xl mx-auto px-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-4">
            <Shield className="h-3.5 w-3.5" /> Legal & Transparency
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-400">
            Last Updated: November 3, 2026 • Effective Date: November 3, 2026
          </p>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-12 space-y-10 text-sm leading-relaxed text-slate-300">
        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <Lock className="h-4 w-4 text-blue-400" /> 1. Introduction & Overview
          </h2>
          <p className="mb-3">
            Welcome to Bluewave (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;). Bluewave is an enterprise email marketing, automation, and customer communication platform hosted at <a href="https://bluewavw.vercel.app" className="text-blue-400 underline">https://bluewavw.vercel.app</a>.
          </p>
          <p>
            We are deeply committed to protecting your personal information and your right to privacy. This policy explains what information we collect, how we use it, how we protect it, and your rights concerning your personal data.
          </p>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <Eye className="h-4 w-4 text-cyan-400" /> 2. Information We Collect
          </h2>
          <ul className="space-y-3 list-disc pl-5">
            <li>
              <strong className="text-white">Account Information:</strong> When you register an account or sign in using Google OAuth, we collect your name, email address, profile photo URL, and account identification tokens.
            </li>
            <li>
              <strong className="text-white">Campaign & Contact Data:</strong> Customer lists, subscriber email addresses, segmentation tags, template content, subject lines, and campaign scheduling preferences that you upload or configure.
            </li>
            <li>
              <strong className="text-white">Email Integration Credentials:</strong> When you connect an email provider (such as Gmail API via OAuth 2.0 or SMTP credentials), we store encrypted authentication tokens and authorization metadata necessary to transmit authorized email messages on your behalf.
            </li>
            <li>
              <strong className="text-white">Telemetry & Analytics:</strong> Aggregate statistics regarding email delivery, opens, clicks, unsubscribes, and browser user-agent data for security and performance optimization.
            </li>
          </ul>
        </section>

        <section className="bg-slate-900/60 border border-blue-500/30 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-blue-300 mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-blue-400" /> 3. Google API Services User Data Policy Compliance
          </h2>
          <p className="mb-3">
            Bluewave&rsquo;s use and transfer to any other app of information received from Google APIs will adhere to the{' '}
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 underline font-medium hover:text-blue-300"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
          <div className="space-y-2 mt-4 text-xs text-slate-300">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>We only request the Google OAuth scopes strictly necessary to authenticate your identity (OpenID/profile/email) and transmit campaign emails you explicitly trigger (Gmail Send scope).</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>We never read your personal Gmail inbox, personal drafts, or incoming messages.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>We never sell Google user data or transfer it to third parties for advertising, profiling, or data brokerage.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>We do not use Google user data to develop, train, or fine-tune generalized artificial intelligence or machine learning models.</span>
            </div>
          </div>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-400" /> 4. How We Use Your Data
          </h2>
          <p className="mb-2">We use collected information solely for legitimate operational purposes, including:</p>
          <ul className="space-y-2 list-disc pl-5">
            <li>Providing, operating, and maintaining the Bluewave application and dashboard.</li>
            <li>Processing and delivering your marketing campaigns and transactional emails.</li>
            <li>Preventing abuse, fraud, spam, and ensuring compliance with anti-spam legislation (such as CAN-SPAM, GDPR, and CASL).</li>
            <li>Delivering support, incident notifications, and essential billing updates.</li>
          </ul>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">5. Data Retention & Deletion</h2>
          <p className="mb-3">
            You retain full ownership of your data at all times. You may disconnect your Google account, delete your subscriber contacts, or terminate your workspace at any time directly through the Settings dashboard.
          </p>
          <p>
            Upon account termination or explicit deletion request, all stored OAuth tokens, recipient profiles, and campaign assets are permanently purged from our active databases within 30 days.
          </p>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">6. Contact Information</h2>
          <p className="mb-2">
            For privacy inquiries, data subject access requests, or questions regarding our security practices, contact our team:
          </p>
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
            <div>Bluewave Privacy & Compliance Operations</div>
            <div>Email: <a href="mailto:support@bluewavw.vercel.app" className="text-blue-400">support@bluewavw.vercel.app</a></div>
            <div>Website: <a href="https://mailchamp-phi.vercel.app" className="text-blue-400">https://mailchamp-phi.vercel.app</a></div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 bg-slate-950 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bluewave Mail. All rights reserved. | <Link href="/terms" className="text-slate-400 hover:text-white">Terms of Service</Link></p>
      </footer>
    </div>
  );
}
