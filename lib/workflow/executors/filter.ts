// Filter & Lead Validation Executor
import { WorkflowItem, WorkflowNodeConfig } from '../types';
import { db } from '../../db';

export async function executeFilterNode(
  items: WorkflowItem[],
  config: WorkflowNodeConfig,
  workspaceId: string
): Promise<WorkflowItem[]> {
  const onlyPending = config.onlyPending !== false; // true by default
  const validateEmail = config.validateEmail !== false; // true by default
  const checkSuppression = config.checkSuppression !== false; // true by default

  const suppressions = checkSuppression ? await db.getSuppressions(workspaceId) : [];
  const suppressedEmails = new Set(suppressions.map((s) => s.email.toLowerCase().trim()));

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const seenEmails = new Set<string>();

  const passedItems: WorkflowItem[] = [];

  for (const item of items) {
    const rawEmail = (item.json.email || item.json['Mail ID'] || '').trim().toLowerCase();

    // 1. Email format check
    if (validateEmail) {
      if (!rawEmail || !emailRegex.test(rawEmail)) {
        continue;
      }
    }

    // 2. Duplicate deduplication in this batch
    if (seenEmails.has(rawEmail)) {
      continue;
    }
    seenEmails.add(rawEmail);

    // 3. Suppression list / unsubscribe check
    if (checkSuppression && suppressedEmails.has(rawEmail)) {
      continue;
    }

    // 4. Status check: Only pending / unsent leads (Column C MUST BE EMPTY)
    // "the automotion i want the sent showing lead do not made mails ok if they have empty only it made mail oky"
    if (onlyPending) {
      const status = (item.json.status || '').toUpperCase();
      const sentColVal = (
        item.json['Sent'] ||
        item.json['sent'] ||
        item.json['SENT'] ||
        item.json['Status'] ||
        item.json['status'] ||
        ''
      ).trim();

      if (status === 'SENT' || status === 'UNSUBSCRIBED' || status === 'REPLIED') {
        continue;
      }
      if (sentColVal !== '' && sentColVal.toUpperCase() !== 'PENDING') {
        continue;
      }
    }

    // 5. Custom conditional filtering if configured
    if (config.customConditionField && config.customConditionValue) {
      const fieldVal = String(item.json[config.customConditionField] || '');
      const operator = config.customConditionOperator || 'equals';
      const targetVal = String(config.customConditionValue);

      let matched = false;
      if (operator === 'equals') matched = fieldVal.toLowerCase() === targetVal.toLowerCase();
      else if (operator === 'notEquals') matched = fieldVal.toLowerCase() !== targetVal.toLowerCase();
      else if (operator === 'contains') matched = fieldVal.toLowerCase().includes(targetVal.toLowerCase());
      else if (operator === 'notContains') matched = !fieldVal.toLowerCase().includes(targetVal.toLowerCase());

      if (!matched) continue;
    }

    passedItems.push({
      ...item,
      json: {
        ...item.json,
        validated_at: new Date().toISOString(),
        is_eligible: true,
      },
    });
  }

  return passedItems;
}
