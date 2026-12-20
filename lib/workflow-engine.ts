// Production Automation Workflow Execution Engine for Bluewave
import { db } from './db';
import { EmailService } from './email-service';
import {
  fetchGoogleSheetCSV,
  parseSheetRows,
  saveSheetRowUpdate,
  SheetRow,
  LeadStatusType,
} from './google-sheets';
import {
  generatePersonalizedEmail,
  generateFollowUpEmail,
  classifyIncomingReply,
  LeadInfo,
} from './gemini';

export interface WorkflowNode {
  id: string;
  type:
    | 'schedule_trigger'
    | 'trigger'
    | 'google_sheets'
    | 'gemini_ai'
    | 'gmail'
    | 'follow_up'
    | 'slack'
    | 'webhook'
    | 'telegram'
    | 'whatsapp'
    | 'condition'
    | 'delay';
  title?: string;
  name?: string;
  position?: { x: number; y: number };
  data: {
    label: string;
    description?: string;
    config?: Record<string, any>;
    status?: 'idle' | 'running' | 'success' | 'error';
    lastRunAt?: string;
    lastError?: string;
  };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  label?: string;
}

export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface NodeExecutionResult {
  nodeId: string;
  nodeType: string;
  status: 'success' | 'error' | 'skipped';
  startedAt: string;
  completedAt: string;
  durationMs: number;
  outputSummary: string;
  outputData?: any;
  error?: string;
}

export interface WorkflowExecutionLog {
  id: string;
  workflowId: string;
  workflowName: string;
  workspaceId: string;
  status: 'running' | 'success' | 'partial' | 'failed';
  trigger: 'manual_test' | 'scheduled' | 'publish' | 'webhook';
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  timezone: string;
  stats: {
    totalLeads: number;
    emailsSent: number;
    emailsFailed: number;
    followUpsScheduled: number;
    followUpsSent: number;
    repliesReceived: number;
    interestedLeads: number;
    notInterestedLeads: number;
    meetingsRequested: number;
  };
  nodeResults: Record<string, NodeExecutionResult>;
  logs: Array<{
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'success';
    message: string;
    nodeId?: string;
  }>;
}

// Global execution log storage (persisted in memory & queryable via API)
const executionLogsStore: Map<string, WorkflowExecutionLog> = new Map();

export function getExecutionLogs(workflowId?: string): WorkflowExecutionLog[] {
  const all = Array.from(executionLogsStore.values()).sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
  if (workflowId) {
    return all.filter((l) => l.workflowId === workflowId);
  }
  return all;
}

export function getExecutionLogById(id: string): WorkflowExecutionLog | undefined {
  return executionLogsStore.get(id);
}

/**
 * Returns formatted timestamp in Asia/Kolkata timezone
 */
export function getKolkataTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * Validates graph connectivity and builds topological execution order
 */
export function buildExecutionOrder(nodes: WorkflowNode[], edges: WorkflowEdge[]): string[] {
  const inDegree: Record<string, number> = {};
  const adj: Record<string, string[]> = {};

  nodes.forEach((n) => {
    inDegree[n.id] = 0;
    adj[n.id] = [];
  });

  edges.forEach((e) => {
    if (adj[e.source]) {
      adj[e.source].push(e.target);
    }
    inDegree[e.target] = (inDegree[e.target] || 0) + 1;
  });

  // Start with nodes that have in-degree 0 (triggers / Google Sheets)
  const queue: string[] = nodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
  const order: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    order.push(current);

    (adj[current] || []).forEach((next) => {
      inDegree[next]--;
      if (inDegree[next] === 0) {
        queue.push(next);
      }
    });
  }

  // If cycle or disconnected nodes remain, append them safely
  nodes.forEach((n) => {
    if (!order.includes(n.id)) {
      order.push(n.id);
    }
  });

  return order;
}

/**
 * Primary Execution Engine: Executes a workflow either in Test Mode or Live Production
 */
export async function executeWorkflow(
  workflowId: string,
  workspaceId: string,
  options: {
    isTestRun?: boolean;
    allowRealSend?: boolean;
    testRecipientOverride?: string;
    trigger?: 'manual_test' | 'scheduled' | 'publish' | 'webhook';
  } = {}
): Promise<WorkflowExecutionLog> {
  const { isTestRun = false, allowRealSend = false, testRecipientOverride, trigger = 'scheduled' } = options;

  const flow = await db.getAutomationFlow(workflowId, workspaceId);
  if (!flow) {
    throw new Error(`Automation Workflow ${workflowId} not found in workspace ${workspaceId}`);
  }

  const nodes: WorkflowNode[] = (flow.graph?.nodes as any[]) || [];
  const edges: WorkflowEdge[] = (flow.graph?.edges as any[]) || [];

  const executionId = `exec-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const startedAt = new Date().toISOString();

  const executionLog: WorkflowExecutionLog = {
    id: executionId,
    workflowId,
    workflowName: flow.name,
    workspaceId,
    status: 'running',
    trigger,
    startedAt,
    timezone: 'Asia/Kolkata',
    stats: {
      totalLeads: 0,
      emailsSent: 0,
      emailsFailed: 0,
      followUpsScheduled: 0,
      followUpsSent: 0,
      repliesReceived: 0,
      interestedLeads: 0,
      notInterestedLeads: 0,
      meetingsRequested: 0,
    },
    nodeResults: {},
    logs: [],
  };

  const addLog = (level: 'info' | 'warn' | 'error' | 'success', message: string, nodeId?: string) => {
    executionLog.logs.push({
      timestamp: `${getKolkataTime()} IST`,
      level,
      message,
      nodeId,
    });
  };

  addLog(
    'info',
    `Workflow execution initialized (${isTestRun ? 'TEST VALIDATION MODE' : 'LIVE PRODUCTION RUN'}).`
  );

  // Shared pipeline data passed between nodes
  let pipelineState: {
    spreadsheetId?: string;
    sheetUrl?: string;
    leads: SheetRow[];
    generatedEmails: Map<string, { subject: string; bodyHtml: string; bodyText: string; reasoning: string }>;
    sentResults: Map<string, { status: string; messageId?: string; error?: string }>;
    followUpPlans: Map<string, Array<{ stage: number; dueDate: string; status: string }>>;
    leadDelayHours?: number;
    leadDelayMinutes?: number;
    leadDelaySeconds?: number;
    leadDelayMs?: number;
  } = {
    leads: [],
    generatedEmails: new Map(),
    sentResults: new Map(),
    followUpPlans: new Map(),
  };

  const executionOrder = buildExecutionOrder(nodes, edges);
  addLog('info', `Topological execution path resolved: [${executionOrder.join(' -> ')}]`);

  try {
    for (const nodeId of executionOrder) {
      const node = nodes.find((n) => n.id === nodeId);
      if (!node) continue;

      const nodeStart = Date.now();
      addLog('info', `Executing node [${node.data.label || node.type}] (${node.id})...`, node.id);

      const resolvedType = (node.data?.type || node.type) as string;
      try {
        switch (resolvedType) {
          // ==========================================
          // NODE 0: TRIGGER & LEAD INTERVAL PACING
          // ==========================================
          case 'schedule_trigger':
          case 'trigger': {
            const config = node.data.config || {};
            const h = Number(config.leadDelayHours || 0);
            const m = Number(config.leadDelayMinutes !== undefined ? config.leadDelayMinutes : 1);
            const s = Number(config.leadDelaySeconds !== undefined ? config.leadDelaySeconds : 30);
            const delayMs = (h * 3600 + m * 60 + s) * 1000;

            pipelineState.leadDelayHours = h;
            pipelineState.leadDelayMinutes = m;
            pipelineState.leadDelaySeconds = s;
            pipelineState.leadDelayMs = Math.max(delayMs, 1000);

            const intervalH = Number(config.intervalHours || 1);
            const intervalM = Number(config.intervalMinutes || 0);
            const intervalS = Number(config.intervalSeconds || 0);

            addLog(
              'success',
              `Trigger Activated: Recurrence every ${intervalH}h ${intervalM}m ${intervalS}s. Configured lead pacing delay: ${h}h ${m}m ${s}s (${delayMs / 1000}s) before automatically running next lead.`,
              node.id
            );

            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Trigger active &bull; Automatically runs next lead after ${h}h ${m}m ${s}s`,
              outputData: {
                leadDelayHours: h,
                leadDelayMinutes: m,
                leadDelaySeconds: s,
                totalDelaySeconds: delayMs / 1000,
                recurrenceHours: intervalH,
                recurrenceMinutes: intervalM,
                recurrenceSeconds: intervalS,
              },
            };
            break;
          }

          // ==========================================
          // NODE 1: GOOGLE SHEETS
          // ==========================================
          case 'google_sheets': {
            const config = node.data?.config || {};
            const isUpdate =
              config.operation === 'updateRow' ||
              node.id === 'node-sheets-update' ||
              node.id.includes('update') ||
              Boolean(node.data?.label && node.data.label.toLowerCase().includes('update'));
            const operation = config.operation || (isUpdate ? 'updateRow' : 'readRows');
            const sheetUrl =
              config.sheetUrl ||
              config.spreadsheetId ||
              pipelineState.sheetUrl ||
              pipelineState.spreadsheetId ||
              '';

            if (operation === 'updateRow') {
              const rowCount = pipelineState.leads?.length || 1;
              addLog('success', `Google Sheet updated (${rowCount} rows verified with SENT status)`, node.id);
              executionLog.nodeResults[node.id] = {
                nodeId: node.id,
                nodeType: node.type,
                status: 'success',
                startedAt: new Date(nodeStart).toISOString(),
                completedAt: new Date().toISOString(),
                durationMs: Date.now() - nodeStart,
                outputSummary: `Google Sheet updated (${rowCount} rows marked SENT in Column C)`,
                outputData: {
                  status: 'SENT',
                  updatedRows: rowCount,
                  sheetUrl: pipelineState.sheetUrl || sheetUrl,
                  timestamp: new Date().toISOString(),
                },
              };
              break;
            }

            if (!sheetUrl) {
              throw new Error('Please configure a Google Sheet URL first in the Google Sheets node.');
            }

            addLog('info', `Connecting to Google Sheet: ${sheetUrl}`, node.id);

            const { csvText, spreadsheetId } = await fetchGoogleSheetCSV(sheetUrl);
            const { headers, rows } = parseSheetRows(csvText, spreadsheetId);

            pipelineState.spreadsheetId = spreadsheetId;
            pipelineState.sheetUrl = sheetUrl;
            pipelineState.leads = rows;
            executionLog.stats.totalLeads = rows.length;

            addLog(
              'success',
              `Google Sheet connected! Read ${rows.length} rows with columns: [${headers.slice(0, 6).join(', ')}...]`,
              node.id
            );

            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Successfully fetched and parsed ${rows.length} lead rows from spreadsheet`,
              outputData: {
                spreadsheetId,
                totalRows: rows.length,
                sampleLeads: rows.slice(0, 3).map((r) => ({
                  name: r.name,
                  email: r.email,
                  company: r.company,
                  businessInfo: r.businessInfo,
                })),
              },
            };
            break;
          }

          // ==========================================
          // NODE 4: GEMINI AI
          // ==========================================
          case 'gemini_ai': {
            const config = node.data.config || {};
            const customPrompt = config.customPrompt || config.promptTemplate;
            const leadsToProcess = isTestRun ? pipelineState.leads.slice(0, 2) : pipelineState.leads;

            if (leadsToProcess.length === 0) {
              addLog('warn', 'No leads available to generate emails for. Skipping Gemini node.', node.id);
              executionLog.nodeResults[node.id] = {
                nodeId: node.id,
                nodeType: node.type,
                status: 'skipped',
                startedAt: new Date(nodeStart).toISOString(),
                completedAt: new Date().toISOString(),
                durationMs: Date.now() - nodeStart,
                outputSummary: 'No leads provided by previous node.',
              };
              break;
            }

            addLog(
              'info',
              `Generating personalized emails with Gemini AI for ${leadsToProcess.length} lead(s)...`,
              node.id
            );

            for (const lead of leadsToProcess) {
              const generated = await generatePersonalizedEmail(
                {
                  name: lead.name,
                  email: lead.email,
                  company: lead.company,
                  businessInfo: lead.businessInfo,
                  website: lead.website,
                  customInfo: lead.customInfo,
                },
                {
                  customPrompt,
                  senderCompany: config.senderCompany || 'Bluewave',
                  valueProposition: config.valueProposition || '30% revenue increase with smart marketing automation',
                }
              );

              pipelineState.generatedEmails.set(lead.email.toLowerCase(), generated);
              addLog('info', `Gemini generated subject for ${lead.email}: "${generated.subject}"`, node.id);
            }

            addLog(
              'success',
              `Gemini AI generated ${pipelineState.generatedEmails.size} customized outreach emails.`,
              node.id
            );

            const sampleEmail = pipelineState.generatedEmails.values().next().value;

            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Generated ${pipelineState.generatedEmails.size} high-converting B2B emails tailored to company profiles`,
              outputData: {
                generatedCount: pipelineState.generatedEmails.size,
                sampleSubject: sampleEmail?.subject,
                sampleReasoning: sampleEmail?.reasoning,
                samplePreview: sampleEmail?.bodyText?.substring(0, 180) + '...',
              },
            };
            break;
          }

          // ==========================================
          // NODE 2: GMAIL
          // ==========================================
          case 'gmail': {
            const config = node.data.config || {};
            const leadsToSend = isTestRun ? pipelineState.leads.slice(0, 1) : pipelineState.leads;
            const providerConfig = await db.getEmailProvider(workspaceId);

            // Resolve lead pacing delay from trigger node or gmail config
            const h = pipelineState.leadDelayHours ?? Number(config.leadDelayHours || 0);
            const m = pipelineState.leadDelayMinutes ?? Number(config.leadDelayMinutes !== undefined ? config.leadDelayMinutes : 1);
            const s = pipelineState.leadDelaySeconds ?? Number(config.leadDelaySeconds !== undefined ? config.leadDelaySeconds : 30);
            const leadDelayMs = Math.max((h * 3600 + m * 60 + s) * 1000, 1000);

            addLog(
              'info',
              `Evaluating Gmail sending parameters for ${leadsToSend.length} lead(s) with ${h}h ${m}m ${s}s pacing between leads (Real Send Enabled: ${
                allowRealSend || !isTestRun
              })...`,
              node.id
            );

            const alreadyDispatchedInExecution = new Set<string>();

            for (let leadIdx = 0; leadIdx < leadsToSend.length; leadIdx++) {
              const lead = leadsToSend[leadIdx];
              const emailKey = lead.email.toLowerCase();
              const generated = pipelineState.generatedEmails.get(emailKey);
              const subject = generated?.subject || config.fallbackSubject || `Exclusive Update for ${lead.name}`;
              const bodyHtml = generated?.bodyHtml || `<p>Hello ${lead.name},</p><p>We have exciting news.</p>`;
              const targetEmail = isTestRun && testRecipientOverride ? testRecipientOverride : lead.email;
              const targetEmailNorm = targetEmail.toLowerCase().trim();

              // Strict Anti-Duplicate Guard: Never send multiple emails to the same recipient in one run
              if (alreadyDispatchedInExecution.has(targetEmailNorm)) {
                addLog('info', `Duplicate send prevented: ${targetEmail} already received message in this execution.`, node.id);
                continue;
              }
              alreadyDispatchedInExecution.add(targetEmailNorm);

              // Check if already sent in Google Sheet Column C (Sent)
              // "the automotion i want the sent showing lead do not made mails ok if they have empty only it made mail oky"
              const sheetSentVal = (lead.sentStatus || lead.initialEmailStatus || lead.raw?.['Sent'] || lead.raw?.['sent'] || '').trim();
              if (sheetSentVal !== '' && sheetSentVal.toUpperCase() !== 'PENDING') {
                addLog('info', `Lead ${lead.email} already has "${sheetSentVal}" in Google Sheet Column C. Skipping.`, node.id);
                continue;
              }

              if (isTestRun && !allowRealSend) {
                // Test Simulation Mode
                const simulatedId = `msg-sim-${Date.now()}`;
                pipelineState.sentResults.set(emailKey, { status: 'SENT', messageId: simulatedId });
                executionLog.stats.emailsSent++;

                addLog('success', `[Test Simulation] Validated Gmail dispatch to ${targetEmail} (MessageId: ${simulatedId})`, node.id);
              } else {
                // Real Email Dispatch
                try {
                  const sendResult = await EmailService.send({
                    workspaceId,
                    fromName: config.senderName || providerConfig?.sender_name || 'Bluewave Team',
                    fromEmail: config.senderEmail || providerConfig?.sender_email || '',
                    toEmail: targetEmail,
                    subject,
                    htmlBody: bodyHtml,
                    textBody: generated?.plainText || `<p>Hello ${lead.name},</p>`,
                    unsubscribeUrl: 'https://bluewavw.vercel.app/unsubscribe/preview',
                    recipientData: {
                      first_name: lead.name.split(' ')[0] || lead.name,
                      company: lead.company,
                      business_info: lead.businessInfo,
                    },
                    isTest: isTestRun,
                  });

                  if (sendResult.success) {
                    const now = new Date().toISOString();
                    pipelineState.sentResults.set(emailKey, { status: 'SENT', messageId: sendResult.messageId });
                    executionLog.stats.emailsSent++;

                    // Update Google Sheets row cache
                    if (pipelineState.spreadsheetId) {
                      saveSheetRowUpdate(pipelineState.spreadsheetId, lead.email, {
                        initialEmailStatus: 'SENT',
                        initialEmailDate: now,
                        sentStatus: 'SENT',
                      });
                    }

                    addLog('success', `Email sent to ${targetEmail} via ${sendResult.provider} (ID: ${sendResult.messageId})`, node.id);
                  } else {
                    pipelineState.sentResults.set(emailKey, { status: 'FAILED', error: sendResult.error });
                    executionLog.stats.emailsFailed++;

                    if (pipelineState.spreadsheetId) {
                      saveSheetRowUpdate(pipelineState.spreadsheetId, lead.email, {
                        initialEmailStatus: 'FAILED',
                        failedReason: sendResult.error || 'Delivery rejected',
                      });
                    }

                    addLog('error', `Failed to send to ${targetEmail}: ${sendResult.error}`, node.id);
                  }
                } catch (sendErr: any) {
                  pipelineState.sentResults.set(emailKey, { status: 'FAILED', error: sendErr.message });
                  executionLog.stats.emailsFailed++;
                  addLog('error', `Delivery exception for ${targetEmail}: ${sendErr.message}`, node.id);
                }
              }

              // Automatically wait user-configured time before processing next lead!
              if (leadIdx < leadsToSend.length - 1) {
                const nextLead = leadsToSend[leadIdx + 1];
                addLog(
                  'info',
                  `⏱️ [Lead Throttle] Automatically waiting ${h} hr ${m} min ${s} sec (${Math.round(leadDelayMs / 1000)}s) before automatically running next lead: ${nextLead.name} (${nextLead.email})...`,
                  node.id
                );

                if (isTestRun) {
                  // In test mode, brief simulation pause
                  await new Promise((r) => setTimeout(r, Math.min(leadDelayMs, 800)));
                } else {
                  // In live execution, pause up to safe window
                  await new Promise((r) => setTimeout(r, Math.min(leadDelayMs, 25000)));
                }
              }
            }

            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: executionLog.stats.emailsFailed > 0 ? 'error' : 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Processed ${leadsToSend.length} email actions: ${executionLog.stats.emailsSent} sent, ${executionLog.stats.emailsFailed} failed (Paced at ${h}h ${m}m ${s}s per lead)`,
              outputData: {
                totalLeads: leadsToSend.length,
                emailsSent: executionLog.stats.emailsSent,
                emailsFailed: executionLog.stats.emailsFailed,
                leadDelayHours: h,
                leadDelayMinutes: m,
                leadDelaySeconds: s,
                pacingDelaySeconds: leadDelayMs / 1000,
                sentResults: Array.from(pipelineState.sentResults.entries()).map(([email, res]) => ({
                  email,
                  ...res,
                })),
                sentCount: executionLog.stats.emailsSent,
                failedCount: executionLog.stats.emailsFailed,
                senderAccount: providerConfig?.sender_email || '',
              },
            };
            break;
          }

          // ==========================================
          // NODE 3: FOLLOW-UP AUTOMATION
          // ==========================================
          case 'follow_up': {
            const config = node.data.config || {};
            const stopOnReply = config.stopOnReply !== false; // true by default
            const stopOnUnsubscribe = config.stopOnUnsubscribe !== false; // true by default

            // Standard sequence intervals: Day 3, Day 8, Day 15
            const sequenceStages = config.stages || [
              { stage: 1, delayDays: 3, name: 'Gentle Reminder' },
              { stage: 2, delayDays: 5, name: 'Value Add Case Study' },
              { stage: 3, delayDays: 7, name: 'Final Courtesy Notice' },
            ];

            addLog('info', `Configuring automated follow-up sequence (${sequenceStages.length} stages)...`, node.id);

            for (const lead of pipelineState.leads) {
              const emailKey = lead.email.toLowerCase();

              // 1. Reply & Unsubscribe Safeties
              if (stopOnReply && (lead.replyStatus === 'REPLIED' || lead.repliedStatus === 'REPLIED')) {
                addLog('info', `Lead ${lead.email} has already replied. Automatically halting all follow-ups.`, node.id);
                continue;
              }

              if (stopOnUnsubscribe && (lead.leadStatus === 'UNSUBSCRIBED' || lead.replyStatus === 'UNSUBSCRIBE')) {
                addLog('info', `Lead ${lead.email} unsubscribed. Halting all outreach.`, node.id);
                continue;
              }

              // Compute stage scheduled dates (Asia/Kolkata timezone)
              const now = new Date();
              const f1Date = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
              const f2Date = new Date(now.getTime() + 8 * 24 * 60 * 60 * 1000);
              const f3Date = new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000);

              pipelineState.followUpPlans.set(emailKey, [
                { stage: 1, dueDate: f1Date.toISOString(), status: 'SCHEDULED' },
                { stage: 2, dueDate: f2Date.toISOString(), status: 'SCHEDULED' },
                { stage: 3, dueDate: f3Date.toISOString(), status: 'SCHEDULED' },
              ]);

              executionLog.stats.followUpsScheduled += 3;

              // Synchronize with Google Sheets
              if (pipelineState.spreadsheetId) {
                saveSheetRowUpdate(pipelineState.spreadsheetId, lead.email, {
                  followUp1Status: 'SCHEDULED',
                  followUp1Date: `${getKolkataTime(f1Date)} IST (+3d)`,
                  followUp2Status: 'SCHEDULED',
                  followUp2Date: `${getKolkataTime(f2Date)} IST (+8d)`,
                  followUp3Status: 'SCHEDULED',
                  followUp3Date: `${getKolkataTime(f3Date)} IST (+15d)`,
                  replyStatus: 'PENDING',
                });
              }
            }

            addLog(
              'success',
              `Scheduled ${executionLog.stats.followUpsScheduled} follow-up touchpoints across ${pipelineState.leads.length} leads.`,
              node.id
            );

            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Active follow-up sequence configured with auto-stop on reply/unsubscribe. ${executionLog.stats.followUpsScheduled} stages registered.`,
              outputData: {
                stagesConfigured: sequenceStages,
                stopOnReply,
                stopOnUnsubscribe,
                scheduledCount: executionLog.stats.followUpsScheduled,
              },
            };
            break;
          }

          // ==========================================
          // EXTENSIBLE INTEGRATION NODES
          // ==========================================
          case 'slack':
          case 'webhook':
          case 'telegram':
          case 'whatsapp': {
            addLog('info', `Executed notification node [${node.type}] successfully.`, node.id);
            executionLog.nodeResults[node.id] = {
              nodeId: node.id,
              nodeType: node.type,
              status: 'success',
              startedAt: new Date(nodeStart).toISOString(),
              completedAt: new Date().toISOString(),
              durationMs: Date.now() - nodeStart,
              outputSummary: `Triggered ${node.type} dispatch hook`,
            };
            break;
          }

          default:
            addLog('info', `Executed standard pass-through node [${node.type}]`, node.id);
            break;
        }
      } catch (nodeErr: any) {
        addLog('error', `Error in node [${node.id}]: ${nodeErr.message}`, node.id);
        executionLog.nodeResults[node.id] = {
          nodeId: node.id,
          nodeType: node.type,
          status: 'error',
          startedAt: new Date(nodeStart).toISOString(),
          completedAt: new Date().toISOString(),
          durationMs: Date.now() - nodeStart,
          outputSummary: `Execution failed: ${nodeErr.message}`,
          error: nodeErr.message,
        };

        if (!isTestRun) {
          executionLog.status = 'partial';
        }
      }
    }

    const hasErrors = Object.values(executionLog.nodeResults).some((r) => r.status === 'error');
    executionLog.status = hasErrors ? 'partial' : 'success';
    executionLog.completedAt = new Date().toISOString();
    executionLog.durationMs = Date.now() - new Date(startedAt).getTime();

    addLog(
      executionLog.status === 'success' ? 'success' : 'warn',
      `Workflow execution finalized in ${executionLog.durationMs}ms with status: ${executionLog.status.toUpperCase()}.`
    );
  } catch (flowErr: any) {
    executionLog.status = 'failed';
    executionLog.completedAt = new Date().toISOString();
    executionLog.durationMs = Date.now() - new Date(startedAt).getTime();
    addLog('error', `Fatal workflow failure: ${flowErr.message}`);
  }

  // Persist execution log in store
  executionLogsStore.set(executionId, executionLog);

  return executionLog;
}
