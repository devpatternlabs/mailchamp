'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, ArrowRight, CheckCircle2, UserCheck, AlertCircle } from 'lucide-react';
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggedOutMsg, setLoggedOutMsg] = useState(false);
  const [returnTo, setReturnTo] = useState('/dashboard');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('logged_out') === 'true') {
        setLoggedOutMsg(true);
      }
      const ret = params.get('returnTo');
      if (ret) {
        setReturnTo(ret);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.user && data.workspace) {
          const sessionPayload = {
            userId: data.user.id,
            email: data.user.email,
            workspaceId: data.workspace.id,
          };
          document.cookie = `bluewave_session=${encodeURIComponent(JSON.stringify(sessionPayload))}; Path=/; Max-Age=604800; SameSite=Lax;`;
        }
        const destination = returnTo && !returnTo.includes('/login') ? returnTo : '/dashboard';
        window.location.href = destination;
      } else {
        setError(data.error || 'Authentication failed. Please check your details.');
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f2f7ff] via-[#f8faff] to-white flex flex-col justify-center items-center p-4 selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 p-8 shadow-xl shadow-blue-900/5 space-y-6">
        {/* Brand */}
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex items-center justify-center group">
            <img
              src="/bluewave-logo.png"
              alt="Bluewave"
              className="h-11 object-contain group-hover:scale-105 transition-transform"
            />
          </Link>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">Sign in to Bluewave</h1>
          <p className="text-xs text-slate-500 max-w-xs mx-auto">
            Access your outreach studio, campaign automations, and audience CRM.
          </p>
        </div>

        {loggedOutMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>You have been logged out successfully.</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span>{error}</span>
              {error.toLowerCase().includes('create an account') && (
                <div className="mt-1">
                  <Link href="/signup" className="text-rose-800 font-bold underline hover:text-rose-950">
                    Click here to create an account &rarr;
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Google OAuth Sign In Button */}
        <div className="space-y-3">
          <GoogleSignInButton mode="signin" redirectTo={returnTo} />
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-xs font-semibold uppercase tracking-wider">or sign in with email</span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        {/* Email & Password Direct Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">Email address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="name@company.com"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">Password</label>
              <Link href="/forgot-password" className="text-[11px] text-blue-600 hover:underline font-semibold">
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#171c42] hover:bg-[#252c66] text-white font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-md shadow-[#171c42]/10 active:scale-[0.99] cursor-pointer mt-2"
          >
            <UserCheck className="w-4 h-4" />
            <span>{loading ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Footer */}
        <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="text-blue-600 font-bold hover:underline">
            Create an account &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}
