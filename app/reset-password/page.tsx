'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      setSuccess(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7faff] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-stroke p-8 shadow-card space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <img src="/bluewave-logo.png" alt="Bluewave" className="h-10 object-contain mx-auto" />
          </Link>
          <h1 className="text-2xl font-black text-navy tracking-tight">Choose a new password</h1>
          <p className="text-xs text-mutedText">Enter a secure password of at least 8 characters.</p>
        </div>

        {success ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-bold text-navy">Password Updated</h3>
            <p className="text-xs text-mutedText">Your password has been changed successfully.</p>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 bg-bluewave-600 text-white rounded-xl text-xs font-bold"
            >
              Sign In Now &rarr;
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-navy block mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
                placeholder="••••••••"
              />
            </div>

            <div>
              <label className="font-bold text-navy block mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-bluewave-600 hover:bg-bluewave-700 text-white font-bold rounded-xl text-xs shadow-md shadow-bluewave-600/20"
            >
              {loading ? 'Updating password...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
