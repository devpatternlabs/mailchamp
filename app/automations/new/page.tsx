'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_N8N_OUTREACH_NODES,
  DEFAULT_N8N_OUTREACH_EDGES,
} from '@/components/automations/n8n-workflow-builder';

export default function NewAutomationPage() {
  const router = useRouter();

  useEffect(() => {
    const createNew = async () => {
      try {
        const res = await fetch('/api/automations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Google Sheets AI Cold Outreach Engine',
            description:
              'Extracts leads from Google Sheets, understands their business with Gemini AI, drafts personalized emails, and dispatches via Gmail with pacing delay between leads.',
            trigger_type: 'google_sheets_sync',
            trigger_config: {
              sheetUrl: '',
              sync_interval: 'hourly',
            },
            status: 'active',
            graph: {
              nodes: DEFAULT_N8N_OUTREACH_NODES,
              edges: DEFAULT_N8N_OUTREACH_EDGES,
            },
          }),
        });
        const data = await res.json();
        if (data.success && data.flow?.id) {
          router.replace(`/automations/${data.flow.id}/builder`);
        } else {
          router.replace('/automations/flow-ai-sheets-outreach/builder');
        }
      } catch (e) {
        console.error(e);
        router.replace('/automations/flow-ai-sheets-outreach/builder');
      }
    };
    createNew();
  }, [router]);

  return (
    <div className="flex items-center justify-center h-screen bg-[#0f172a] text-white">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-mono font-bold text-slate-400">Initializing Turnkey Outreach Canvas...</p>
      </div>
    </div>
  );
}
