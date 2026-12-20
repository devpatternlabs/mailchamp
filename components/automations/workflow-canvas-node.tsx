// Custom React Flow Node Component for Bluewave Workflow Canvas matching exact n8n-inspired reference design
import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import {
  Calendar,
  Clock,
  FileSpreadsheet,
  Sparkles,
  Mail,
  Filter,
  GitBranch,
  Settings2,
  Hourglass,
  Users,
  Send,
  Loader2,
  Check,
  AlertCircle,
  Play,
  RotateCcw,
  CheckCheck,
  Database,
} from 'lucide-react';
import { WorkflowNodeType } from '@/lib/workflow/types';

// Official SVG Brand Icons
function GoogleSheetsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <rect x="3" y="3" width="18" height="18" rx="3.5" fill="#107C41" />
      <path d="M8 7h8v2H8V7zm0 4h8v2H8v-2zm0 4h5v2H8v-2z" fill="#ffffff" />
      <path d="M14 15h2v2h-2v-2z" fill="#A1DAB4" />
    </svg>
  );
}

function GmailIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path fill="#4285F4" d="M2 6v12a2 2 0 0 0 2 2h3V10.5L2 6.5V6z" />
      <path fill="#34A853" d="M17 20h3a2 2 0 0 0 2-2V6l-5 4.5V20z" />
      <path fill="#EA4335" d="M17 10.5 12 6.75 7 10.5V5.25L12 1.5l5 3.75v5.25z" />
      <path fill="#FBBC04" d="M2 6l5 4.5V5.25L12 1.5 2 6z" />
    </svg>
  );
}

const NODE_DEFINITIONS: Record<
  string,
  {
    icon: any;
    isCustomSvg?: boolean;
    customSvg?: any;
    color: string;
    borderColor: string;
    bgTint: string;
  }
> = {
  schedule_trigger: {
    icon: Calendar,
    color: '#F59E0B',
    borderColor: 'border-[#F59E0B]',
    bgTint: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  },
  trigger: {
    icon: Calendar,
    color: '#F59E0B',
    borderColor: 'border-[#F59E0B]',
    bgTint: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  },
  manual_trigger: {
    icon: Play,
    color: '#10B981',
    borderColor: 'border-[#10B981]',
    bgTint: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
  },
  google_sheets: {
    icon: FileSpreadsheet,
    isCustomSvg: true,
    customSvg: GoogleSheetsIcon,
    color: '#10B981',
    borderColor: 'border-[#10B981]',
    bgTint: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
  },
  sheets: {
    icon: FileSpreadsheet,
    isCustomSvg: true,
    customSvg: GoogleSheetsIcon,
    color: '#10B981',
    borderColor: 'border-[#10B981]',
    bgTint: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
  },
  filter: {
    icon: Filter,
    color: '#06B6D4',
    borderColor: 'border-[#06B6D4]',
    bgTint: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400',
  },
  gemini_ai: {
    icon: Sparkles,
    color: '#A855F7',
    borderColor: 'border-[#A855F7]',
    bgTint: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
  },
  ai: {
    icon: Sparkles,
    color: '#A855F7',
    borderColor: 'border-[#A855F7]',
    bgTint: 'bg-purple-500/10 border-purple-500/30 text-purple-400',
  },
  gmail: {
    icon: Mail,
    isCustomSvg: true,
    customSvg: GmailIcon,
    color: '#EA4335',
    borderColor: 'border-[#EA4335]',
    bgTint: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
  },
  email: {
    icon: Mail,
    isCustomSvg: true,
    customSvg: GmailIcon,
    color: '#EA4335',
    borderColor: 'border-[#EA4335]',
    bgTint: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
  },
  send_email: {
    icon: Send,
    color: '#F43F5E',
    borderColor: 'border-[#F43F5E]',
    bgTint: 'bg-rose-500/10 border-rose-500/30 text-rose-400',
  },
  manual_approval: {
    icon: Users,
    color: '#F59E0B',
    borderColor: 'border-[#F59E0B]',
    bgTint: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  },
  wait: {
    icon: Hourglass,
    color: '#F59E0B',
    borderColor: 'border-[#F59E0B]',
    bgTint: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  },
  if_condition: {
    icon: GitBranch,
    color: '#3B82F6',
    borderColor: 'border-[#3B82F6]',
    bgTint: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  },
};

export const BluewaveCanvasNode = memo(({ id, data, selected }: NodeProps) => {
  const safeData = data || {};
  const nodeType = (safeData.type || 'trigger') as WorkflowNodeType;

  // Icon and visual identity
  const def = NODE_DEFINITIONS[nodeType] || {
    icon: Settings2,
    color: '#3B82F6',
    borderColor: 'border-[#3B82F6]',
    bgTint: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  };
  let IconComponent = def.icon;
  let isCustomSvg = def.isCustomSvg;
  let customSvg = def.customSvg;
  let bgTint = def.bgTint;
  let nodeBorderColor = def.borderColor;
  let nodeColorHex = def.color;

  // If node is Gmail Dispatch / send email, use pink send plane icon matching reference image
  if (
    (nodeType === 'gmail' &&
      (safeData.config?.operation === 'sendEmail' ||
        safeData.label?.toLowerCase().includes('dispatch') ||
        safeData.label?.toLowerCase().includes('send'))) ||
    nodeType === 'send_email'
  ) {
    isCustomSvg = false;
    customSvg = undefined;
    IconComponent = Send;
    bgTint = 'bg-rose-500/10 border-rose-500/30 text-rose-400';
    nodeBorderColor = 'border-rose-500/60';
    nodeColorHex = '#F43F5E';
  }

  const rawStatus = safeData.status || 'idle';
  const status: 'idle' | 'running' | 'success' | 'error' | 'waiting' =
    rawStatus === 'waiting_approval' ? 'waiting' : rawStatus;

  const isTrigger =
    nodeType === 'manual_trigger' ||
    nodeType === 'schedule_trigger' ||
    nodeType === 'webhook_trigger' ||
    nodeType === 'trigger';

  // Dynamic pill duration / text display matching user reference screenshots
  const itemsCount = typeof safeData.itemsInCount === 'number'
    ? safeData.itemsInCount
    : typeof safeData.itemsOutCount === 'number'
    ? safeData.itemsOutCount
    : 0;

  let pillText = safeData.pillText || `${itemsCount} item${itemsCount === 1 ? '' : 's'}`;
  let pillIconType: 'clock' | 'database' = safeData.pillIcon || 'database';

  if (status === 'running') {
    pillIconType = 'clock';
    if (safeData.pillText && safeData.pillText.startsWith('Running')) {
      pillText = safeData.pillText;
    } else if (nodeType === 'gmail' && safeData.config?.operation === 'createDraft') {
      pillText = 'Running... 1.6s';
    } else if (nodeType === 'google_sheets' && safeData.config?.operation === 'updateRow') {
      pillText = 'Running... 1.8s';
    } else if (nodeType === 'gemini_ai') {
      pillText = 'Running... 2.9s';
    } else {
      pillText = 'Running...';
    }
  } else if (status === 'waiting') {
    pillIconType = 'clock';
    pillText = 'Waiting';
  } else if (status === 'error') {
    pillIconType = 'clock';
    pillText = 'Failed';
  } else if (status === 'success') {
    if (nodeType === 'schedule_trigger' || nodeType === 'trigger') {
      pillIconType = 'clock';
      pillText = '10s';
    } else if (nodeType === 'manual_approval' || id === 'node-approval') {
      pillIconType = 'clock';
      pillText = 'Approved';
    } else if (nodeType === 'gmail' && safeData.config?.operation === 'createDraft') {
      pillIconType = 'database';
      pillText = 'Draft created';
    } else if (id === 'node-gmail-send' || nodeType === 'send_email' || (nodeType === 'gmail' && safeData.config?.operation === 'sendEmail')) {
      pillIconType = 'database';
      pillText = 'Sent';
    } else if (id === 'node-sheets-update' || (nodeType === 'google_sheets' && safeData.config?.operation === 'updateRow')) {
      pillIconType = 'database';
      pillText = 'Updated';
    } else if (nodeType === 'google_sheets' && safeData.config?.operation === 'readRows') {
      pillIconType = 'database';
      pillText = safeData.lastExecution?.durationMs ? `${(safeData.lastExecution.durationMs / 1000).toFixed(1)}s` : '0.8s';
    } else if (nodeType === 'filter') {
      pillIconType = 'database';
      pillText = safeData.lastExecution?.durationMs ? `${(safeData.lastExecution.durationMs / 1000).toFixed(1)}s` : '0.4s';
    } else if (nodeType === 'gemini_ai') {
      pillIconType = 'database';
      pillText = safeData.lastExecution?.durationMs ? `${(safeData.lastExecution.durationMs / 1000).toFixed(1)}s` : '2.9s';
    } else if (safeData.lastExecution?.durationMs) {
      pillIconType = 'database';
      pillText = `${(safeData.lastExecution.durationMs / 1000).toFixed(1)}s`;
    } else {
      pillText = `${itemsCount} item${itemsCount === 1 ? '' : 's'}`;
    }
  } else {
    // IDLE state
    if (nodeType === 'schedule_trigger' || nodeType === 'trigger') {
      pillIconType = 'clock';
      pillText = 'Every 10s';
    } else if (id === 'node-gmail-send' || id === 'node-sheets-update' || safeData.executionState === 'pending') {
      pillIconType = 'clock';
      pillText = 'Pending';
    } else if (nodeType === 'manual_approval') {
      pillIconType = 'clock';
      pillText = 'Idle';
    } else {
      pillIconType = 'database';
      pillText = safeData.pillText || 'Idle';
    }
  }

  // 5 Execution State styling matching n8n reference screenshots
  let containerStyle: React.CSSProperties = {
    transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)',
  };
  let borderClasses = `${nodeBorderColor} shadow-lg`;

  if (status === 'running') {
    // RUNNING: Brilliant neon electric green/cyan (#00E5A8 / #00CFFF) glow halo matching exact screenshot
    borderClasses = 'border-[#00E5A8]';
    containerStyle = {
      ...containerStyle,
      boxShadow: '0 0 0 2px #00E5A8, 0 0 35px rgba(0, 229, 168, 0.75), 0 0 70px rgba(0, 207, 255, 0.4)',
      background: 'linear-gradient(180deg, rgba(0, 229, 168, 0.12) 0%, rgba(11, 19, 41, 0.98) 100%)',
    };
  } else if (status === 'success') {
    // SUCCESS: Crisp completed emerald border
    borderClasses = 'border-[#10B981]';
    containerStyle = {
      ...containerStyle,
      boxShadow: '0 0 18px rgba(16, 185, 129, 0.4), 0 0 8px rgba(16, 185, 129, 0.25)',
    };
  } else if (status === 'waiting') {
    // WAITING: Amber breathing animation
    borderClasses = 'border-[#F59E0B] animate-pulse';
    containerStyle = {
      ...containerStyle,
      boxShadow: '0 0 24px rgba(245, 158, 11, 0.45)',
    };
  } else if (status === 'error') {
    // ERROR: Red failed border
    borderClasses = 'border-[#EF4444]';
    containerStyle = {
      ...containerStyle,
      boxShadow: '0 0 24px rgba(239, 68, 68, 0.55)',
    };
  } else {
    // IDLE: Vibrant colored border with gentle ambient glow as seen in reference image
    borderClasses = `${nodeBorderColor}`;
    containerStyle = {
      ...containerStyle,
      boxShadow: `0 0 14px ${nodeColorHex}22`,
    };
  }

  if (selected && status !== 'running') {
    borderClasses = `${nodeBorderColor} ring-2 ring-blue-500/50`;
  }

  return (
    <div
      style={containerStyle}
      className={`relative w-[220px] min-h-[195px] rounded-2xl bg-[#0b1329]/95 border-2 shadow-2xl backdrop-blur-xl p-4 flex flex-col justify-between text-white select-none ${borderClasses} group`}
    >
      {/* INPUT HANDLE (Left) */}
      {!isTrigger && (
        <Handle
          type="target"
          position={Position.Left}
          className="!w-3 !h-3 !bg-[#0b1329] !border-2 !border-[#00E5A8] hover:!scale-125 !transition-transform cursor-pointer !-left-[7px] z-10 shadow-[0_0_8px_#00E5A8]"
        />
      )}

      {/* OUTPUT HANDLE (Right) */}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-3 !h-3 !bg-[#0b1329] !border-2 !border-[#00E5A8] hover:!scale-125 !transition-transform cursor-crosshair !-right-[7px] z-10 shadow-[0_0_8px_#00E5A8]"
      />

      {/* CARD TOP: BRAND ICON (Left) & STATUS INDICATOR (Right) */}
      <div className="flex items-center justify-between mb-3">
        {/* Brand / Tool Icon */}
        <div className="shrink-0">
          {isCustomSvg && customSvg ? (
            React.createElement(customSvg, { className: 'w-7 h-7' })
          ) : (
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${bgTint}`}>
              <IconComponent className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Top-Right Status Badge */}
        <div className="shrink-0">
          {status === 'running' ? (
            /* Running Spinner in top-right corner matching Image 2 */
            <div className="w-5 h-5 rounded-full border-2 border-slate-700 border-t-[#00E5A8] animate-spin shadow-[0_0_8px_#00E5A8]" />
          ) : status === 'error' ? (
            <div className="w-5 h-5 rounded-full bg-[#EF4444] text-white flex items-center justify-center animate-bounce shadow-md shadow-rose-500/40">
              <AlertCircle className="w-3 h-3 stroke-[3]" />
            </div>
          ) : status === 'waiting' ? (
            <div className="w-5 h-5 rounded-full bg-[#F59E0B] text-slate-950 flex items-center justify-center animate-pulse shadow-md shadow-[#F59E0B]/50">
              <Clock className="w-3 h-3 stroke-[3]" />
            </div>
          ) : status === 'success' ? (
            /* Success: Green circle checkmark matching screenshot */
            <div className="w-5 h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-md shadow-[#10B981]/50 animate-in zoom-in duration-200">
              <Check className="w-3 h-3 stroke-[3]" />
            </div>
          ) : null}
        </div>
      </div>

      {/* CARD MIDDLE: TITLE & SUBTITLE */}
      <div className="space-y-1 mb-3 flex-1 flex flex-col justify-start">
        <h4 className="font-extrabold text-[13px] text-white leading-tight tracking-wide line-clamp-1">
          {safeData.label || id}
        </h4>
        {nodeType === 'google_sheets' && safeData.config?.operation === 'readRows' && !safeData.config?.sheetUrl ? (
          <p className="text-[11px] text-amber-400 font-semibold leading-snug line-clamp-2 flex items-center gap-1">
            <span>⚠️ Sheet not connected</span>
          </p>
        ) : (
          <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">
            {status === 'running' && nodeType === 'gmail' && safeData.config?.operation === 'createDraft'
              ? 'Creating a draft email in Gmail...'
              : safeData.description || 'Configured automation step'}
          </p>
        )}
      </div>

      {/* CARD BOTTOM: CLEAN STATUS PILL */}
      <div className="mt-auto">
        {status === 'running' ? (
          <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-[#00E5A8] bg-[#00E5A8]/10 text-[#00E5A8] text-[11px] font-mono font-bold shadow-md shadow-[#00E5A8]/20 animate-pulse">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>{pillText.startsWith('Running') ? pillText : `Running... ${pillText}`}</span>
          </div>
        ) : status === 'waiting' ? (
          <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-[#F59E0B]/60 bg-[#F59E0B]/10 text-[#F59E0B] text-[11px] font-mono font-bold">
            <Clock className="w-3 h-3" />
            <span>Waiting</span>
          </div>
        ) : status === 'error' ? (
          <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-rose-800/80 bg-rose-950/40 text-rose-300 text-[11px] font-mono font-bold">
            <AlertCircle className="w-3 h-3" />
            <span>Failed</span>
          </div>
        ) : status === 'success' ? (
          <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-[11px] font-mono font-bold shadow-sm shadow-emerald-500/10">
            {pillIconType === 'clock' ? (
              <Clock className="w-3 h-3 text-emerald-400" />
            ) : (
              <Database className="w-3 h-3 text-emerald-400" />
            )}
            <span>{pillText}</span>
          </div>
        ) : (
          <div className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-slate-800/90 bg-slate-900/80 text-slate-300 text-[11px] font-mono">
            {pillIconType === 'clock' ? (
              <Clock className="w-3 h-3 text-slate-400" />
            ) : (
              <Database className="w-3 h-3 text-slate-400" />
            )}
            <span>{pillText}</span>
          </div>
        )}
      </div>
    </div>
  );
});

BluewaveCanvasNode.displayName = 'BluewaveCanvasNode';
