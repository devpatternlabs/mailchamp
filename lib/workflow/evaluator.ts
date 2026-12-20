// Safe Expression Evaluator for Bluewave Workflow Engine (n8n-compatible expressions)

export interface EvaluationContext {
  $json: Record<string, any>;
  $itemIndex: number;
  $node?: Record<string, { json: Record<string, any>; output?: any[] }>;
  $env?: Record<string, string>;
  $now?: string;
  $executionId?: string;
}

/**
 * Safely accesses a nested property using dot-notation or bracket-notation
 * E.g. "user.profile.name" or "items[0].email" or '["Mail ID"]'
 */
export function getNestedProperty(obj: any, path: string): any {
  if (obj === null || obj === undefined) return undefined;
  if (!path || path.trim() === '') return obj;

  // Normalize bracket notation like: ["Mail ID"] or ['field'] to .Mail ID
  const normalizedPath = path
    .replace(/\[\s*['"]([^'"]+)['"]\s*\]/g, '.$1')
    .replace(/\[\s*(\d+)\s*\]/g, '.$1')
    .replace(/^\./, '');

  const parts = normalizedPath.split('.');
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) {
      return undefined;
    }
    // Prevent prototype pollution or accessing internals
    if (part === '__proto__' || part === 'constructor' || part === 'prototype') {
      return undefined;
    }
    current = current[part];
  }

  return current;
}

/**
 * Resolves expression string against context without using eval()
 * Matches {{ expression }} blocks and substitutes values
 */
export function evaluateExpression(template: string, context: EvaluationContext): string {
  if (typeof template !== 'string') return String(template ?? '');

  return template.replace(/\{\{([^{}]+)\}\}/g, (_match, rawExpr) => {
    const expr = rawExpr.trim();

    // 1. $now or $now.iso
    if (expr === '$now' || expr === '$now.iso') {
      return context.$now || new Date().toISOString();
    }
    if (expr === '$now.date') {
      return new Date().toISOString().split('T')[0];
    }
    if (expr === '$now.time') {
      return new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' });
    }

    // 2. $itemIndex
    if (expr === '$itemIndex') {
      return String(context.$itemIndex);
    }

    // 3. $executionId
    if (expr === '$executionId') {
      return context.$executionId || '';
    }

    // 4. $json.property or $json["property"]
    if (expr.startsWith('$json')) {
      const propPath = expr.substring(5).trim();
      const val = getNestedProperty(context.$json, propPath);
      return val !== undefined && val !== null ? (typeof val === 'object' ? JSON.stringify(val) : String(val)) : '';
    }

    // 5. $node["node-id"].json.property
    const nodeMatch = expr.match(/^\$node\[\s*['"]([^'"]+)['"]\s*\](?:\.json)?(.*)$/);
    if (nodeMatch && context.$node) {
      const nodeId = nodeMatch[1];
      const remainingPath = (nodeMatch[2] || '').replace(/^\.json/, '');
      const targetNode = context.$node[nodeId];
      if (targetNode?.json) {
        const val = getNestedProperty(targetNode.json, remainingPath);
        return val !== undefined && val !== null ? (typeof val === 'object' ? JSON.stringify(val) : String(val)) : '';
      }
      return '';
    }

    // 6. Direct property shorthand e.g. {{ name }} or {{ email }} -> maps to $json.name
    const directVal = getNestedProperty(context.$json, expr);
    if (directVal !== undefined && directVal !== null) {
      return typeof directVal === 'object' ? JSON.stringify(directVal) : String(directVal);
    }

    return '';
  });
}

/**
 * Recursively resolves all expressions within a config object or payload
 */
export function resolveConfigExpressions<T>(config: T, context: EvaluationContext): T {
  if (config === null || config === undefined) return config;

  if (typeof config === 'string') {
    return evaluateExpression(config, context) as unknown as T;
  }

  if (Array.isArray(config)) {
    return config.map((item) => resolveConfigExpressions(item, context)) as unknown as T;
  }

  if (typeof config === 'object') {
    const resolved: Record<string, any> = {};
    for (const [key, value] of Object.entries(config)) {
      resolved[key] = resolveConfigExpressions(value, context);
    }
    return resolved as unknown as T;
  }

  return config;
}
