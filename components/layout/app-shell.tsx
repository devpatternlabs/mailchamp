'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Public marketing homepage
  const isMarketing = pathname === '/';

  // Standalone auth pages
  const isStandaloneAuth = [
    '/login',
    '/signup',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/accept-invite',
  ].some((r) => pathname?.startsWith(r));

  if (isMarketing) {
    return <main className="min-h-screen w-full bg-surface">{children}</main>;
  }

  if (isStandaloneAuth) {
    return (
      <main className="min-h-screen w-full bg-surface flex items-center justify-center p-4">
        {children}
      </main>
    );
  }

  // Full-screen visual email builder & visual workflow builder (n8n canvas)
  const isFullScreenEditor =
    pathname === '/templates/new' ||
    pathname === '/automations/builder' ||
    Boolean(pathname && /^\/automations\/builder/.test(pathname)) ||
    Boolean(pathname && /^\/templates\/[^/]+\/edit/.test(pathname)) ||
    Boolean(pathname && /^\/campaigns\/[^/]+\/editor/.test(pathname)) ||
    Boolean(pathname && /^\/automations\/[^/]+\/(builder|edit)/.test(pathname));

  if (isFullScreenEditor) {
    return <main className="w-screen h-screen overflow-hidden bg-[#0a1122]">{children}</main>;
  }

  // Full-page Template Viewer (No sidebar clutter)
  const isFullTemplateView = Boolean(pathname && /^\/templates\/[^/]+$/.test(pathname));
  if (isFullTemplateView) {
    return <main className="w-full min-h-screen bg-surface-container-low overflow-x-hidden">{children}</main>;
  }

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen">
      <Sidebar />
      <div className="pl-64 flex flex-col min-h-screen">
        <Header />
        <main className="relative pt-16 bg-surface min-h-screen flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
