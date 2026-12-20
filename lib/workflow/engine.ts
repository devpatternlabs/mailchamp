// Real n8n-Style Workflow Execution Engine for Bluewave
import { db } from '../db';
import {
  WorkflowExecution,
  WorkflowItem,
  NodeExecutionData,
  CanvasNode,
  CanvasEdge,
  WorkflowNodeType,
} from './types';
import { executionStore } from './store';
import { executeTriggerNode } from './executors/trigger';
import { executeGoogleSheetsNode } from './executors/sheets';
import { executeFilterNode } from './executors/filter';
import { executeAiNode } from './executors/ai';
import { executeGmailNode } from './executors/gmail';
import {
  executeIfNode,
  executeSetDataNode,
  executeWaitNode,
  executeSplitBatchesNode,
  executeHttpRequestNode,
} from './executors/logic';

export interface ExecuteWorkflowOptions {
  isTestRun?: boolean;
  allowRealSend?: boolean;
  testRecipientOverride?: string;
  trigger?: 'manual' | 'schedule' | 'webhook' | 'test' | 'retry';
  triggerPayload?: Record<string, any>;
  targetNodeId?: string; // For testing an individual node or up to selected node
}

/**
 * Validates graph connectivity and builds topological execution order
 */
export function buildDependencyGraph(nodes: CanvasNode[], edges: CanvasEdge[]) {
  const inDegree: Record<string, number> = {};
  const adj: Record<string, Array<{ target: string; sourceHandle?: string | null }>> = {};

  nodes.forEach((n) => {
    inDegree[n.id] = 0;
    adj[n.id] = [];
  });

  edges.forEach((e) => {
    if (adj[e.source]) {
      adj[e.source].push({ target: e.target, sourceHandle: e.sourceHandle });
    }
    inDegree[e.target] = (inDegree[e.target] || 0) + 1;
  });

  // Start with nodes that have 0 incoming edges (Triggers)
  const queue: string[] = nodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
  const order: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);

    (adj[current] || []).forEach(({ target }) => {
      inDegree[target]--;
      if (inDegree[target] === 0) {
        queue.push(target);
      }
    });
  }

  // Include any remaining disconnected nodes
  nodes.forEach((n) => {
    if (!order.includes(n.id)) {
      order.push(n.id);
    }
  });

  return { order, adj, inDegree };
}

/**
 * Executes a full workflow or runs up to a target node
 */
export async function runWorkflowExecution(
  workflowId: string,
  workspaceId: string,
  options: ExecuteWorkflowOptions = {}
): Promise<WorkflowExecution> {
  const {
    isTestRun = false,
    allowRealSend = false,
    testRecipientOverride,
    trigger = 'manual',
    triggerPayload,
    targetNodeId,
  } = options;

  const flow = await db.getAutomationFlow(workflowId, workspaceId);
  if (!flow) {
    throw new Error(`Automation Workflow "${workflowId}" not found in workspace "${workspaceId}"`);
  }

  const nodes: CanvasNode[] = (flow.graph?.nodes as any[]) || [];
  const edges: CanvasEdge[] = (flow.graph?.edges as any[]) || [];

  if (nodes.length === 0) {
    throw new Error('Cannot execute empty workflow: No nodes found on canvas');
  }

  const executionId = `exec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const startedAt = new Date().toISOString();

  const execution: WorkflowExecution = {
    id: executionId,
    workflowId,
    workflowName: flow.name,
    workspaceId,
    status: 'running',
    trigger,
    startedAt,
    timezone: 'Asia/Kolkata',
    stats: {
      itemsIn: 0,
      itemsOut: 0,
      emailsSent: 0,
      draftsCreated: 0,
      errorsCount: 0,
    },
    nodeResults: {},
    logs: [],
  };

  executionStore.saveExecution(execution);

  const addLog = (level: 'info' | 'warn' | 'error' | 'success', message: string, nodeId?: string) => {
    executionStore.addExecutionLog(executionId, level, message, nodeId);
  };

  addLog(
    'info',
    `Workflow execution initialized (${isTestRun ? 'TEST VALIDATION' : 'LIVE PRODUCTION'}) [ID: ${executionId}]`
  );

  const { order, adj } = buildDependencyGraph(nodes, edges);
  addLog('info', `Resolved topological execution path: [${order.join(' ➔ ')}]`);

  // Node inputs storage: Map<nodeId, WorkflowItem[]>
  const nodeInputs: Map<string, WorkflowItem[]> = new Map();
  // Node outputs storage: Map<nodeId, WorkflowItem[]>
  const nodeOutputs: Map<string, WorkflowItem[]> = new Map();

  // Root triggers get initial trigger items
  const rootNodeId = order[0];
  nodeInputs.set(rootNodeId, [{ json: { mode: isTestRun ? 'test' : 'live', timestamp: startedAt } }]);

  let executionFailed = false;

  for (const nodeId of order) {
    // If targetNodeId specified (testing up to specific node), stop once reached
    if (targetNodeId && nodeOutputs.has(targetNodeId)) {
      break;
    }

    const node = nodes.find((n) => n.id === nodeId);
    if (!node) continue;

    const nodeType = (node.data.type || node.type) as WorkflowNodeType;
    const nodeName = node.data.label || node.id;
    const inputItems = nodeInputs.get(nodeId) || [];

    const nodeStart = Date.now();
    addLog('info', `Executing node [${nodeName}] (${nodeType}) with ${inputItems.length} input item(s)...`, nodeId);

    const nodeResult: NodeExecutionData = {
      nodeId,
      nodeType,
      nodeName,
      status: 'running',
      input: inputItems,
      output: [],
      startedAt: new Date(nodeStart).toISOString(),
    };
    executionStore.updateExecutionNode(executionId, nodeResult);

    try {
      let outputItems: WorkflowItem[] = [];

      switch (nodeType) {
        // ==========================================
        // TRIGGERS
        // ==========================================
        case 'manual_trigger':
        case 'trigger':
        case 'schedule_trigger':
        case 'webhook_trigger': {
          outputItems = await executeTriggerNode(nodeType, node.data.config || {}, triggerPayload);
          nodeResult.summary = `Trigger activated &bull; Emitted ${outputItems.length} initial execution item`;
          break;
        }

        // ==========================================
        // GOOGLE SHEETS
        // ==========================================
        case 'google_sheets': {
          const isUpdate =
            node.data?.config?.operation === 'updateRow' ||
            node.id === 'node-sheets-update' ||
            node.id.includes('update') ||
            Boolean(node.data?.label && node.data.label.toLowerCase().includes('update'));

          const flowSheetUrl =
            node.data?.config?.sheetUrl ||
            nodes.find(
              (n) => (n.data?.type === 'google_sheets' || n.type === 'google_sheets') && n.data?.config?.sheetUrl
            )?.data?.config?.sheetUrl ||
            (flow?.trigger_config as any)?.spreadsheet_url ||
            '';

          const nodeConfig = {
            ...node.data?.config,
            operation: node.data?.config?.operation || (isUpdate ? 'updateRow' : 'readRows'),
            sheetUrl: flowSheetUrl,
          };
          outputItems = await executeGoogleSheetsNode(inputItems, nodeConfig, {
            sheetUrl: flowSheetUrl,
            isTestRun,
          });
          execution.stats.itemsIn = outputItems.length;
          nodeResult.summary = isUpdate
            ? `Google Sheet updated &bull; Lead marked SENT in Column C`
            : `Processed spreadsheet &bull; Read/Updated ${outputItems.length} lead rows`;
          break;
        }

        // ==========================================
        // FILTER & VALIDATION
        // ==========================================
        case 'filter': {
          outputItems = await executeFilterNode(inputItems, node.data.config || {}, workspaceId);
          nodeResult.summary = `Filtered: ${outputItems.length} of ${inputItems.length} leads passed eligibility checks`;
          break;
        }

        // ==========================================
        // GEMINI AI
        // ==========================================
        case 'gemini_ai': {
          outputItems = await executeAiNode(inputItems, node.data.config || {});
          nodeResult.summary = `Generated AI personalization for ${outputItems.length} leads`;
          break;
        }

        // ==========================================
        // GMAIL
        // ==========================================
        case 'gmail': {
          outputItems = await executeGmailNode(inputItems, node.data.config || {}, {
            workspaceId,
            executionId,
            isTestRun,
            allowRealSend,
            testRecipientOverride,
          });

          const sentCount = outputItems.filter((i) => i.json.status === 'SENT').length;
          const draftCount = outputItems.filter((i) => i.json.status === 'DRAFT_CREATED').length;
          const failedCount = outputItems.filter((i) => i.json.status === 'FAILED').length;

          execution.stats.emailsSent += sentCount;
          execution.stats.draftsCreated += draftCount;
          execution.stats.errorsCount += failedCount;

          nodeResult.summary =
            node.data.config?.operation === 'createDraft'
              ? `Created ${draftCount} real Gmail drafts in user mailbox`
              : `Dispatched ${sentCount} emails (${failedCount} failed)`;
          break;
        }

        // ==========================================
        // LOGIC NODES
        // ==========================================
        case 'if_condition': {
          const { trueItems, falseItems } = executeIfNode(inputItems, node.data.config || {});
          outputItems = trueItems; // default branch

          // Route to connected nodes based on sourceHandle: 'true' or 'false'
          (adj[nodeId] || []).forEach((edgeTarget) => {
            if (edgeTarget.sourceHandle === 'false') {
              const prev = nodeInputs.get(edgeTarget.target) || [];
              nodeInputs.set(edgeTarget.target, [...prev, ...falseItems]);
            } else {
              const prev = nodeInputs.get(edgeTarget.target) || [];
              nodeInputs.set(edgeTarget.target, [...prev, ...trueItems]);
            }
          });

          nodeResult.summary = `Evaluated condition: ${trueItems.length} TRUE, ${falseItems.length} FALSE`;
          break;
        }

        case 'set_data': {
          outputItems = executeSetDataNode(inputItems, node.data.config || {});
          nodeResult.summary = `Transformed fields across ${outputItems.length} items`;
          break;
        }

        case 'wait':
        case 'delay': {
          outputItems = await executeWaitNode(inputItems, node.data.config || {}, isTestRun);
          nodeResult.summary = `Resumed execution after delay`;
          break;
        }

        case 'split_batches': {
          outputItems = executeSplitBatchesNode(inputItems, node.data.config || {});
          nodeResult.summary = `Split into batch of ${outputItems.length} items`;
          break;
        }

        case 'http_request': {
          outputItems = await executeHttpRequestNode(inputItems, node.data.config || {});
          nodeResult.summary = `Executed external HTTP requests`;
          break;
        }

        case 'manual_approval': {
          if (node.data.config?.requireApproval && !isTestRun) {
            execution.status = 'waiting_approval';
            nodeResult.status = 'waiting_approval';
            nodeResult.output = inputItems;
            nodeResult.summary = `Execution paused waiting for operator approval`;
            executionStore.updateExecutionNode(executionId, nodeResult);
            addLog('warn', `Workflow paused: operator manual approval required before sending`, nodeId);
            return execution;
          }
          outputItems = inputItems;
          nodeResult.summary = `Approved: Proceeding with execution`;
          break;
        }

        default:
          outputItems = inputItems;
          nodeResult.summary = `Passthrough step`;
      }

      // Record successful step output
      nodeOutputs.set(nodeId, outputItems);
      nodeResult.status = 'success';
      nodeResult.output = outputItems;
      nodeResult.completedAt = new Date().toISOString();
      nodeResult.durationMs = Date.now() - nodeStart;

      executionStore.updateExecutionNode(executionId, nodeResult);
      addLog('success', `Completed [${nodeName}] in ${nodeResult.durationMs}ms: ${nodeResult.summary}`, nodeId);

      // Pass output items to all downstream connected nodes (unless handled by IF branching)
      if (nodeType !== 'if_condition') {
        (adj[nodeId] || []).forEach((edgeTarget) => {
          const prev = nodeInputs.get(edgeTarget.target) || [];
          nodeInputs.set(edgeTarget.target, [...prev, ...outputItems]);
        });
      }
    } catch (err: any) {
      executionFailed = true;
      execution.stats.errorsCount++;

      nodeResult.status = 'error';
      nodeResult.error = err.message || 'Execution failed';
      nodeResult.completedAt = new Date().toISOString();
      nodeResult.durationMs = Date.now() - nodeStart;
      nodeResult.summary = `Error: ${err.message}`;

      executionStore.updateExecutionNode(executionId, nodeResult);
      addLog('error', `Node [${nodeName}] failed: ${err.message}`, nodeId);

      // Stop downstream execution on critical failure
      break;
    }
  }

  execution.completedAt = new Date().toISOString();
  execution.durationMs = Date.now() - new Date(startedAt).getTime();
  execution.status = executionFailed ? 'failed' : 'success';

  executionStore.saveExecution(execution);
  addLog(
    executionFailed ? 'error' : 'success',
    `Workflow finished in ${execution.durationMs}ms with final status: ${execution.status.toUpperCase()}`
  );

  return execution;
}
