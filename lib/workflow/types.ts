// Core Data Structures for Bluewave n8n-Style Workflow Automation Engine

export interface WorkflowItem {
  json: Record<string, any>;
  binary?: Record<string, {
    data: string; // base64
    mimeType: string;
    fileName?: string;
  }>;
  pairedItem?: number | number[];
  error?: string;
}

export type NodeExecutionStatus = 'idle' | 'running' | 'success' | 'error' | 'skipped' | 'waiting_approval';

export interface NodeExecutionData {
  nodeId: string;
  nodeType: string;
  nodeName: string;
  status: NodeExecutionStatus;
  input: WorkflowItem[];
  output: WorkflowItem[];
  error?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  summary?: string;
  logs?: string[];
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  workspaceId: string;
  status: 'running' | 'success' | 'failed' | 'cancelled' | 'waiting_approval';
  trigger: 'manual' | 'schedule' | 'webhook' | 'test' | 'retry';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  timezone: string;
  stats: {
    itemsIn: number;
    itemsOut: number;
    emailsSent: number;
    draftsCreated: number;
    errorsCount: number;
  };
  nodeResults: Record<string, NodeExecutionData>;
  logs: Array<{
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'success';
    message: string;
    nodeId?: string;
  }>;
}

export type WorkflowNodeType =
  // Triggers
  | 'manual_trigger'
  | 'schedule_trigger'
  | 'webhook_trigger'
  // Google Sheets
  | 'google_sheets'
  // AI
  | 'gemini_ai'
  // Gmail
  | 'gmail'
  // Logic & Flow
  | 'if_condition'
  | 'filter'
  | 'set_data'
  | 'split_batches'
  | 'merge'
  | 'wait'
  | 'http_request'
  | 'manual_approval'
  // Legacy Aliases
  | 'trigger'
  | 'follow_up'
  | 'slack';

export interface WorkflowNodeConfig {
  [key: string]: any;
}

export interface CanvasNodeData {
  label: string;
  description?: string;
  type: WorkflowNodeType;
  config: WorkflowNodeConfig;
  status?: NodeExecutionStatus;
  itemsInCount?: number;
  itemsOutCount?: number;
  lastExecution?: {
    durationMs?: number;
    status: NodeExecutionStatus;
    error?: string;
  };
}

export interface CanvasNode {
  id: string;
  type: string; // custom React Flow node type e.g. 'bluewaveNode'
  position: { x: number; y: number };
  data: CanvasNodeData;
  dragHandle?: string;
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null; // e.g. 'true' | 'false' for IF nodes
  targetHandle?: string | null;
  label?: string;
  animated?: boolean;
  style?: Record<string, any>;
}

export interface WorkflowGraphData {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  viewport?: { x: number; y: number; zoom: number };
}
