'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users, CheckCircle2, ArrowRight } from 'lucide-react';

export default function AcceptInvitePage() {
  const [accepted, setAccepted] = useState(false);

  return (
    <div className="min-h-screen bg-[#f7faff] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stroke p-8 shadow-card space-y-6 text-center">
        <Link href="/" className="inline-block">
          <img src="/bluewave-logo.png" alt="Bluewave" className="h-10 object-contain mx-auto" />
        </Link>
        <div className="w-12 h-12 rounded-2xl bg-ice text-bluewave-600 flex items-center justify-center mx-auto">
          <Users className="w-6 h-6" />
        </div>

        {accepted ? (
          <div className="space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h1 className="text-xl font-black text-navy">Welcome to the Team!</h1>
            <p className="text-xs text-mutedText">Your workspace access has been granted.</p>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-3 bg-bluewave-600 text-white rounded-xl text-xs font-bold"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            <h1 className="text-2xl font-black text-navy tracking-tight">You've Been Invited!</h1>
            <p className="text-xs text-mutedText leading-relaxed">
              You were invited to collaborate on <strong>Bluewave Studio</strong> as an <strong>Editor</strong>.
            </p>
            <button
              onClick={() => setAccepted(true)}
              className="w-full py-3 bg-bluewave-600 hover:bg-bluewave-700 text-white font-bold rounded-xl text-xs shadow-md shadow-bluewave-600/20"
            >
              Accept Invitation & Join Workspace
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
