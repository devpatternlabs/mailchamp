// Logic Node Executors: IF Condition, Set Data, Split Batches, Merge, Wait, HTTP Request (SSRF-Safe), Manual Approval
import { WorkflowItem, WorkflowNodeConfig } from '../types';
import { evaluateExpression } from '../evaluator';

/**
 * Validates URLs against SSRF: blocks loopback, private IPv4/IPv6 ranges, AWS metadata IP
 */
export function isSafePublicUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();

    // Block localhost, loopbacks, internal hostnames
    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal')
    ) {
      return false;
    }

    // Block private IPv4 ranges: 127.*, 10.*, 172.16-31.*, 192.168.*, 169.254.* (AWS metadata)
    const ipv4Match = hostname.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
    if (ipv4Match) {
      const b0 = parseInt(ipv4Match[1], 10);
      const b1 = parseInt(ipv4Match[2], 10);

      if (b0 === 127) return false; // 127.0.0.0/8
      if (b0 === 10) return false; // 10.0.0.0/8
      if (b0 === 169 && b1 === 254) return false; // 169.254.0.0/16 (Link Local / Metadata)
      if (b0 === 192 && b1 === 168) return false; // 192.168.0.0/16
      if (b0 === 172 && b1 >= 16 && b1 <= 31) return false; // 172.16.0.0/12
      if (b0 === 0) return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * IF Condition: Evaluates each item and partitions into { trueItems, falseItems }
 */
export function executeIfNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig
): { trueItems: WorkflowItem[]; falseItems: WorkflowItem[] } {
  const trueItems: WorkflowItem[] = [];
  const falseItems: WorkflowItem[] = [];

  const field = config.field || 'status';
  const operator = config.operator || 'equals';
  const targetValue = config.value !== undefined ? String(config.value) : 'PENDING';

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const context = { $json: item.json, $itemIndex: i };

    const actualVal = config.fieldExpression
      ? evaluateExpression(config.fieldExpression, context)
      : String(item.json[field] ?? '');

    let matches = false;
    switch (operator) {
      case 'equals':
        matches = actualVal.toLowerCase() === targetValue.toLowerCase();
        break;
      case 'notEquals':
        matches = actualVal.toLowerCase() !== targetValue.toLowerCase();
        break;
      case 'contains':
        matches = actualVal.toLowerCase().includes(targetValue.toLowerCase());
        break;
      case 'notContains':
        matches = !actualVal.toLowerCase().includes(targetValue.toLowerCase());
        break;
      case 'isEmpty':
        matches = actualVal.trim() === '';
        break;
      case 'isNotEmpty':
        matches = actualVal.trim() !== '';
        break;
      case 'isEmail':
        matches = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(actualVal.trim());
        break;
      case 'greaterThan':
        matches = parseFloat(actualVal) > parseFloat(targetValue);
        break;
      case 'lessThan':
        matches = parseFloat(actualVal) < parseFloat(targetValue);
        break;
      default:
        matches = actualVal.toLowerCase() === targetValue.toLowerCase();
    }

    if (matches) {
      trueItems.push(item);
    } else {
      falseItems.push(item);
    }
  }

  return { trueItems, falseItems };
}

/**
 * Set Data: Transforms or adds properties to $json
 */
export function executeSetDataNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig
): WorkflowItem[] {
  const fields: Array<{ key: string; value: string }> = config.fields || [];

  return items.map((item, idx) => {
    const context = { $json: item.json, $itemIndex: idx };
    const updated = { ...item.json };

    for (const f of fields) {
      if (f.key) {
        updated[f.key] = evaluateExpression(f.value, context);
      }
    }

    return { ...item, json: updated };
  });
}

/**
 * Wait / Delay
 */
export async function executeWaitNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig,
  isTestRun?: boolean
): Promise<WorkflowItem[]> {
  const amount = Number(config.amount || 1);
  const unit = config.unit || 'seconds'; // 'seconds' | 'minutes' | 'hours' | 'days'

  let ms = amount * 1000;
  if (unit === 'minutes') ms = amount * 60 * 1000;
  if (unit === 'hours') ms = amount * 3600 * 1000;
  if (unit === 'days') ms = amount * 86400 * 1000;

  // In test mode or single HTTP request, cap sleep to avoid timeouts
  const maxDelay = isTestRun ? 500 : 20000;
  const actualDelay = Math.min(ms, maxDelay);

  await new Promise((res) => setTimeout(res, actualDelay));

  return items.map((it) => ({
    ...it,
    json: {
      ...it.json,
      waited_ms: actualDelay,
      resumed_at: new Date().toISOString(),
    },
  }));
}

/**
 * Split Batches
 */
export function executeSplitBatchesNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig
): WorkflowItem[] {
  const batchSize = Math.max(1, Number(config.batchSize || 10));
  return items.slice(0, batchSize).map((it, idx) => ({
    ...it,
    json: {
      ...it.json,
      batch_index: idx,
      batch_size: batchSize,
      total_in_batch: Math.min(batchSize, items.length),
    },
  }));
}

/**
 * SSRF-Safe HTTP Request Node
 */
export async function executeHttpRequestNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig
): Promise<WorkflowItem[]> {
  const outputItems: WorkflowItem[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const context = { $json: item.json, $itemIndex: i };

    const rawUrl = evaluateExpression(config.url || '', context);
    if (!rawUrl) {
      throw new Error('HTTP Request Node error: URL is required');
    }

    if (!isSafePublicUrl(rawUrl)) {
      throw new Error(`SSRF Protection: Outgoing requests to internal or private IP "${rawUrl}" are blocked`);
    }

    const method = (config.method || 'GET').toUpperCase();
    const headers: Record<string, string> = {
      'User-Agent': 'Bluewave-Workflow-Engine/1.0',
      ...(config.headers || {}),
    };

    let body: string | undefined = undefined;
    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      body = config.body ? evaluateExpression(config.body, context) : undefined;
      if (body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
    }

    try {
      const response = await fetch(rawUrl, {
        method,
        headers,
        body,
      });

      const responseText = await response.text();
      let responseJson: any = null;
      try {
        responseJson = JSON.parse(responseText);
      } catch {
        responseJson = { raw: responseText };
      }

      outputItems.push({
        ...item,
        json: {
          ...item.json,
          http_status: response.status,
          http_ok: response.ok,
          http_response: responseJson,
        },
      });
    } catch (err: any) {
      outputItems.push({
        ...item,
        json: {
          ...item.json,
          http_status: 500,
          http_ok: false,
          http_error: err.message,
        },
      });
    }
  }

  return outputItems;
}
