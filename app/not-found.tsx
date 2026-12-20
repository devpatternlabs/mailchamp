import React from 'react';
import Link from 'next/link';
import { Mail, LayoutDashboard, Layers, Users, ArrowLeft, Search, Sparkles } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6 bg-white p-8 rounded-3xl border border-bluewave-100 shadow-xl shadow-bluewave-500/5">
        <div className="w-16 h-16 rounded-2xl bg-bluewave-50 border border-bluewave-200 text-bluewave-600 flex items-center justify-center mx-auto shadow-inner">
          <Sparkles className="w-8 h-8 text-bluewave-600" />
        </div>

        <div>
          <span className="text-xs font-extrabold uppercase tracking-widest text-bluewave-600">404 — Page Not Found</span>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight mt-1">Looking for something?</h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            The page, campaign, or template you are looking for may have been moved, renamed, or is currently being created.
          </p>
        </div>

        <div className="pt-2 grid grid-cols-2 gap-2 text-xs font-semibold">
          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 p-3 rounded-xl bg-bluewave-600 text-white hover:bg-bluewave-700 shadow-sm transition-all"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/campaigns"
            className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 bg-white text-navy hover:bg-slate-50 transition-all"
          >
            <Mail className="w-4 h-4 text-bluewave-600" />
            <span>Campaigns</span>
          </Link>
          <Link
            href="/templates"
            className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 bg-white text-navy hover:bg-slate-50 transition-all"
          >
            <Layers className="w-4 h-4 text-bluewave-600" />
            <span>Templates</span>
          </Link>
          <Link
            href="/audience"
            className="flex items-center justify-center gap-2 p-3 rounded-xl border border-slate-200 bg-white text-navy hover:bg-slate-50 transition-all"
          >
            <Users className="w-4 h-4 text-bluewave-600" />
            <span>Audience</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <Link
            href="/dashboard"
            className="text-xs text-slate-500 hover:text-navy inline-flex items-center gap-1.5 font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to main overview</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
