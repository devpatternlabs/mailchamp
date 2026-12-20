// Persistent Execution State & History Store for Bluewave Workflows
import fs from 'fs';
import path from 'path';
import { WorkflowExecution, NodeExecutionData } from './types';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', '.data') : path.join(process.cwd(), '.data');
const EXECUTIONS_FILE = path.join(DATA_DIR, 'workflow_executions.json');

class WorkflowExecutionStore {
  private cache: Map<string, WorkflowExecution> = new Map();
  private isLoaded = false;

  private ensureLoaded() {
    if (this.isLoaded) return;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(EXECUTIONS_FILE)) {
        const raw = fs.readFileSync(EXECUTIONS_FILE, 'utf-8');
        const list: WorkflowExecution[] = JSON.parse(raw);
        if (Array.isArray(list)) {
          list.forEach((exec) => this.cache.set(exec.id, exec));
        }
      }
    } catch (e) {
      console.warn('Failed reading workflow executions from disk:', e);
    }
    this.isLoaded = true;
  }

  private persist() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const list = Array.from(this.cache.values())
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
        .slice(0, 100); // keep most recent 100 executions
      fs.writeFileSync(EXECUTIONS_FILE, JSON.stringify(list, null, 2), 'utf-8');
    } catch (e) {
      console.warn('Failed writing workflow executions to disk:', e);
    }
  }

  public saveExecution(execution: WorkflowExecution): void {
    this.ensureLoaded();
    this.cache.set(execution.id, execution);
    this.persist();
  }

  public getExecution(id: string): WorkflowExecution | undefined {
    this.ensureLoaded();
    return this.cache.get(id);
  }

  public listExecutions(filter?: string | { workflowId?: string; workspaceId?: string }): WorkflowExecution[] {
    this.ensureLoaded();
    const list = Array.from(this.cache.values()).sort(
      (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
    if (typeof filter === 'string') {
      return list.filter((e) => e.workflowId === filter || e.workspaceId === filter);
    }
    if (filter) {
      return list.filter((e) => {
        if (filter.workflowId && e.workflowId !== filter.workflowId) return false;
        if (filter.workspaceId && e.workspaceId !== filter.workspaceId) return false;
        return true;
      });
    }
    return list;
  }

  public updateExecutionNode(executionId: string, nodeData: NodeExecutionData): void {
    this.ensureLoaded();
    const exec = this.cache.get(executionId);
    if (exec) {
      exec.nodeResults[nodeData.nodeId] = nodeData;
      this.persist();
    }
  }

  public addExecutionLog(
    executionId: string,
    level: 'info' | 'warn' | 'error' | 'success',
    message: string,
    nodeId?: string
  ): void {
    this.ensureLoaded();
    const exec = this.cache.get(executionId);
    if (exec) {
      exec.logs.push({
        timestamp: new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date()) + ' IST',
        level,
        message,
        nodeId,
      });
      this.persist();
    }
  }
}

export const executionStore = new WorkflowExecutionStore();
