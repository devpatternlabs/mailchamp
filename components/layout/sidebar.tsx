'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Mail,
  Users,
  GitBranch,
  Layers,
  Sparkles,
  ShieldCheck,
  FlaskConical,
  Filter,
  Crown,
  FileSpreadsheet,
  Settings,
  BarChart3,
  Globe,
  Radio,
  FileText,
  Inbox,
  FormInput,
  Zap,
  Puzzle,
  PieChart,
  Megaphone,
  LogOut,
} from 'lucide-react';

interface NavItem {
  name: string;
  href: string;
  iconName: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', iconName: 'dashboard' },
  { name: 'Workflow Builder', href: '/automations/builder', iconName: 'account_tree' },
  { name: 'Automations', href: '/automations', iconName: 'alt_route' },
  { name: 'Campaigns', href: '/campaigns', iconName: 'campaign' },
  { name: 'Templates', href: '/templates', iconName: 'description' },
  { name: 'Audience Contacts', href: '/audience', iconName: 'group' },
  { name: 'Google Sheets Flow', href: '/automations/google-sheets', iconName: 'table_chart' },
  { name: 'Segments', href: '/segments', iconName: 'pie_chart' },
  { name: 'Forms', href: '/forms', iconName: 'dynamic_form' },
  { name: 'Transactional', href: '/testing', iconName: 'api' },
  { name: 'Integrations', href: '/integrations', iconName: 'extension' },
  { name: 'Connected Sites', href: '/settings/domains', iconName: 'globe' },
  { name: 'Admin Console', href: '/admin', iconName: 'shield', adminOnly: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    try {
      const match = document.cookie.match(/bluewave_session=([^;]+)/);
      if (match) {
        const session = JSON.parse(decodeURIComponent(match[1]));
        const email = session.email?.toLowerCase().trim();
        if (email) setUserEmail(email);
        if (email === 'explorewithharizz@gmail.com' || email === 'devpatternlabs@gmail.com') {
          setIsAdmin(true);
        }
      }
    } catch {}

    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data.isAdmin) setIsAdmin(true);
        if (data?.user?.email || data?.email) {
          setUserEmail(data?.user?.email || data?.email);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    document.cookie = 'bluewave_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    document.cookie = 'bluewave_google_tokens=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    if (typeof window !== 'undefined') {
      window.location.href = '/login?logged_out=true';
    }
  };

  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-surface-container-low z-50 flex flex-col pt-4 pb-6 select-none border-r border-surface-container-high/60">
      {/* Brand Logo */}
      <div className="px-6 mb-6 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 group">
          <img
            src="/bluewave-logo.png"
            alt="Bluewave"
            className="h-8 object-contain group-hover:scale-105 transition-transform"
          />
        </Link>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname?.startsWith(item.href));

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center px-4 py-2.5 rounded-xl transition-all gap-3 text-sm ${
                isActive
                  ? 'bg-primary-container text-on-primary-container font-bold shadow-sm'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] shrink-0">
                {item.iconName}
              </span>
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Session & Logout Card at bottom of Sidebar */}
      <div className="px-4 pt-3 border-t border-surface-container-high/60 mt-auto space-y-2">
        <Link
          href="/settings/profile"
          className="flex items-center gap-3 px-3 py-2 rounded-xl bg-surface-container-high/40 hover:bg-surface-container-high text-xs transition-colors group"
        >
          <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-xs shrink-0">
            {userEmail ? userEmail[0].toUpperCase() : 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-on-surface truncate text-xs">
              {userEmail ? userEmail.split('@')[0] : 'My Account'}
            </div>
            <div className="text-[11px] font-mono text-on-surface-variant truncate">
              {userEmail || 'Signed in'}
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-rose-200/80 bg-rose-50/70 hover:bg-rose-100/90 text-rose-700 text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
          title="Sign out of your account"
        >
          <LogOut className="w-4 h-4 text-rose-600" />
          <span>Log Out</span>
        </button>
      </div>
    </aside>
  );
}
