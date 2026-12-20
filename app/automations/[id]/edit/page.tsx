'use client';

import React, { useState, useEffect, Component, ErrorInfo, ReactNode } from 'react';
import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  DEFAULT_N8N_OUTREACH_NODES,
  DEFAULT_N8N_OUTREACH_EDGES,
} from '@/lib/workflow/presets';

// Dynamic client-only import with ssr: false strictly prevents React Flow hydration/DOM mismatch exceptions
const N8nWorkflowBuilder = dynamic(
  () => import('@/components/automations/n8n-workflow-builder'),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-screen bg-[#0a1122] text-white">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-blue-500/20"></div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-white tracking-wide">Loading Bluewave Workflow Builder...</p>
            <p className="text-xs font-mono text-slate-400">Initializing reactive node graph & execution engine</p>
          </div>
        </div>
      </div>
    ),
  }
);

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class CanvasErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Canvas client-side error caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-[#0a1122] text-white p-6">
          <div className="max-w-md w-full bg-[#111c35] border border-slate-700/80 rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center mx-auto text-xl">
              ⚡
            </div>
            <h2 className="text-base font-extrabold text-white">Canvas Restored Cleanly</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              We recovered from a client-side execution interruption. Click below to continue working on your automation with clean state.
            </p>
            {this.state.error && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/40 text-[11px] text-rose-300 font-mono text-left max-h-28 overflow-auto break-all">
                {this.state.error.message || String(this.state.error)}
              </div>
            )}
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false });
                  if (typeof window !== 'undefined') {
                    window.location.reload();
                  }
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition-all shadow-md shadow-blue-500/20 cursor-pointer"
              >
                Reload Workflow Canvas
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function AutomationEditorPage({ params }: { params?: { id?: string } }) {
  const routeParams = useParams();
  const flowId = (params?.id || (routeParams?.id as string) || 'flow-ai-sheets-outreach');
  const [flow, setFlow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFlow() {
      try {
        const res = await fetch(`/api/automations/${flowId}`);
        const data = await res.json().catch(() => ({}));
        if (data.success && data.flow) {
          const loadedFlow = data.flow;
          if (!loadedFlow.graph) {
            loadedFlow.graph = {
              nodes: [],
              edges: [],
            };
          }
          setFlow(loadedFlow);
        } else {
          setFlow({
            id: flowId,
            name: 'AI Lead Outreach & Multi-Channel Automation',
            status: 'draft',
            graph: {
              nodes: [],
              edges: [],
            },
          });
        }
      } catch (e) {
        console.error('Error loading flow:', e);
        setFlow({
          id: flowId,
          name: 'AI Lead Outreach & Multi-Channel Automation',
          status: 'draft',
          graph: {
            nodes: DEFAULT_N8N_OUTREACH_NODES,
            edges: DEFAULT_N8N_OUTREACH_EDGES,
          },
        });
      } finally {
        setLoading(false);
      }
    }
    loadFlow();
  }, [flowId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#0a1122] text-white">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto shadow-lg shadow-blue-500/20"></div>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-white tracking-wide">Loading Bluewave Workflow Builder...</p>
            <p className="text-xs font-mono text-slate-400">Loading AI Automation Canvas...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <N8nWorkflowBuilder initialFlow={flow} />
    </CanvasErrorBoundary>
  );
}
