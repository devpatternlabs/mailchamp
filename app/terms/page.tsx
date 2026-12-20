import React from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service | Bluewave Mail & Marketing Automation',
  description: 'Terms of Service governing the use of Bluewave Mail and marketing automation tools.',
};

export default function TermsOfServicePage() {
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
            <BookOpen className="h-3.5 w-3.5" /> Agreement
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-3">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-400">
            Last Updated: November 3, 2026 • Effective Date: November 3, 2026
          </p>
        </div>
      </div>

      {/* Content */}
      <main className="max-w-4xl mx-auto px-4 py-12 space-y-10 text-sm leading-relaxed text-slate-300">
        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">1. Acceptance of Terms</h2>
          <p className="mb-3">
            By creating an account, accessing, or using Bluewave (&ldquo;Service&rdquo;), hosted at <a href="https://bluewavw.vercel.app" className="text-blue-400 underline">https://bluewavw.vercel.app</a>, you agree to be bound by these Terms of Service. If you do not agree to these terms, you may not access or use the Service.
          </p>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">2. Acceptable Use Policy & Anti-Spam</h2>
          <p className="mb-3">
            Bluewave maintains a zero-tolerance policy for unsolicited bulk email (spam), phishing, malicious software dissemination, and deceptive sender identity practices.
          </p>
          <div className="space-y-2 mt-2 text-xs">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>You must have explicit, verifiable consent (opt-in) from every recipient before sending them marketing communications.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>All marketing communications must include a working 1-click unsubscribe mechanism and an accurate physical postal address.</span>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>You agree to comply with all relevant email laws, including the CAN-SPAM Act, CASL, and GDPR.</span>
            </div>
          </div>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">3. Third-Party Integrations & Google OAuth</h2>
          <p className="mb-3">
            When connecting third-party services such as Google OAuth or Gmail API, you authorize Bluewave to interact with those services solely in accordance with the permissions and scopes you explicitly authorize.
          </p>
          <p>
            You may revoke Bluewave&rsquo;s access at any time through your Google Security Account Settings or through the Bluewave Email Provider integrations panel.
          </p>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">4. Limitation of Liability</h2>
          <p>
            To the maximum extent permitted by applicable law, Bluewave shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or operational downtime resulting from your use of the service.
          </p>
        </section>

        <section className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 sm:p-8">
          <h2 className="text-lg font-bold text-white mb-3">5. Contact Information</h2>
          <p className="mb-2">For inquiries regarding these Terms of Service, contact:</p>
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
            <div>Bluewave Operations & Legal</div>
            <div>Email: <a href="mailto:support@bluewavw.vercel.app" className="text-blue-400">support@bluewavw.vercel.app</a></div>
            <div>Website: <a href="https://mailchamp-phi.vercel.app" className="text-blue-400">https://mailchamp-phi.vercel.app</a></div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 bg-slate-950 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} Bluewave Mail. All rights reserved. | <Link href="/privacy" className="text-slate-400 hover:text-white">Privacy Policy</Link></p>
      </footer>
    </div>
  );
}
