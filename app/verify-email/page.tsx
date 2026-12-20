'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ShieldCheck, ArrowRight } from 'lucide-react';

export default function VerifyEmailPage() {
  const [verified, setVerified] = useState(true);

  return (
    <div className="min-h-screen bg-[#f7faff] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stroke p-8 shadow-card space-y-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-navy tracking-tight">Email Verified Successfully!</h1>
          <p className="text-xs text-mutedText mt-1.5 leading-relaxed">
            Your identity has been authenticated. You now have full access to your Bluewave Marketing Studio workspace.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 px-6 py-3 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
        >
          <span>Go to Dashboard</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
