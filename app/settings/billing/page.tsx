'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkles, Check, Zap, ArrowRight } from 'lucide-react';

export default function BillingSettingsPage() {
  const [currentPlan, setCurrentPlan] = useState('studio');
  const [toastMsg, setToastMsg] = useState('');

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      price: '$29/mo',
      sends: '10,000 sends/mo',
      contacts: 'Up to 2,500 contacts',
      features: ['Basic templates', 'Single automation flow', 'Standard deliverability'],
    },
    {
      id: 'growth',
      name: 'Growth',
      price: '$79/mo',
      sends: '25,000 sends/mo',
      contacts: 'Up to 5,000 contacts',
      features: ['Custom sender domains', '3 automation flows', 'Dynamic segmentation', 'A/B testing'],
    },
    {
      id: 'studio',
      name: 'Studio',
      price: '$149/mo',
      sends: '50,000 sends/mo',
      contacts: 'Up to 15,000 contacts',
      popular: true,
      features: ['Unlimited automation flows', 'Dedicated IP pools', 'AI Copy Assistant', 'Team roles & RBAC', 'Priority deliverability'],
    },
    {
      id: 'scale',
      name: 'Scale',
      price: '$299/mo',
      sends: '250,000 sends/mo',
      contacts: 'Up to 50,000 contacts',
      features: ['Custom SLA', 'Multi-tenant workspaces', 'Enterprise webhooks', 'Dedicated account manager'],
    },
  ];

  const handleSelectPlan = (pId: string) => {
    setCurrentPlan(pId);
    setToastMsg(`Plan updated to ${pId.toUpperCase()}!`);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const tabs = [
    { name: 'General Profile', href: '/settings', active: false },
    { name: 'Sender Domains', href: '/settings/domains', active: false },
    { name: 'Team & Roles', href: '/settings/team', active: false },
    { name: 'Subscription & Quotas', href: '/settings/billing', active: true },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-navy text-white px-5 py-3 rounded-xl shadow-modal text-xs font-semibold z-50 animate-bounce">
          ✦ {toastMsg}
        </div>
      )}

      {/* Header */}
      <div>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Billing & Quotas</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Plans & Usage Meter</h1>
        <p className="text-mutedText text-sm mt-0.5">
          Review your monthly sending capacity, contact limits, and plan tier features.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-stroke pb-1">
        {tabs.map((t) => (
          <Link
            key={t.name}
            href={t.href}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              t.active
                ? 'bg-bluewave-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-navy hover:bg-slate-100'
            }`}
          >
            {t.name}
          </Link>
        ))}
      </div>

      {/* Usage Meter Card */}
      <div className="bg-white p-6 rounded-2xl border border-stroke shadow-card grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold text-navy">
            <span>Monthly Sends Quota</span>
            <span className="text-bluewave-600">1,420 / 50,000 (3%)</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className="bg-gradient-to-r from-bluewave-600 to-sky-400 h-2.5 rounded-full" style={{ width: '3%' }}></div>
          </div>
          <span className="text-[11px] text-mutedText block">Resets on the 1st of every month.</span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs font-bold text-navy">
            <span>Active Contact Limit</span>
            <span className="text-bluewave-600">6 / 15,000 (0.1%)</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full" style={{ width: '1%' }}></div>
          </div>
          <span className="text-[11px] text-mutedText block">Suppressed contacts do not count towards your quota.</span>
        </div>
      </div>

      {/* Plans Pricing Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.map((p) => {
          const isCurrent = currentPlan === p.id;
          return (
            <div
              key={p.id}
              className={`bg-white rounded-2xl p-5 border flex flex-col justify-between transition-all relative ${
                isCurrent
                  ? 'border-bluewave-600 ring-2 ring-bluewave-600/30 shadow-elevated'
                  : 'border-stroke hover:border-bluewave-300 shadow-card'
              }`}
            >
              {p.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-bluewave-600 text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full tracking-wider shadow">
                  Most Popular
                </div>
              )}

              <div>
                <h3 className="font-extrabold text-navy text-base">{p.name}</h3>
                <div className="text-2xl font-black text-navy mt-2 mb-1">{p.price}</div>
                <div className="text-[11px] text-mutedText space-y-0.5 mb-4">
                  <div>{p.sends}</div>
                  <div>{p.contacts}</div>
                </div>

                <div className="space-y-2 border-t border-stroke pt-3 text-[11px] text-slate-600">
                  {p.features.map((f, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-bluewave-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 mt-4">
                <button
                  type="button"
                  onClick={() => handleSelectPlan(p.id)}
                  className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-700 cursor-default'
                      : 'bg-bluewave-600 hover:bg-bluewave-700 text-white shadow-md shadow-bluewave-600/20'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : 'Select Plan'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
