// Trigger Executors: Manual, Schedule, Webhook
import { WorkflowItem, WorkflowNodeConfig } from '../types';

export async function executeTriggerNode(
  type: string,
  config: WorkflowNodeConfig,
  triggerPayload?: Record<string, any>
): Promise<WorkflowItem[]> {
  const timestamp = new Date().toISOString();

  switch (type) {
    case 'manual_trigger':
    case 'trigger': {
      const mock = config.mockPayload || {};
      return [
        {
          json: {
            trigger: 'manual',
            timestamp,
            ...mock,
            ...(triggerPayload || {}),
          },
        },
      ];
    }

    case 'schedule_trigger': {
      const h = Number(config.leadDelayHours || 0);
      const m = Number(config.leadDelayMinutes !== undefined ? config.leadDelayMinutes : 1);
      const s = Number(config.leadDelaySeconds !== undefined ? config.leadDelaySeconds : 30);
      const intervalH = Number(config.intervalHours || 1);
      const intervalM = Number(config.intervalMinutes || 0);
      const intervalS = Number(config.intervalSeconds || 0);

      return [
        {
          json: {
            trigger: 'schedule',
            timestamp,
            interval: `${intervalH}h ${intervalM}m ${intervalS}s`,
            leadPacingDelay: `${h}h ${m}m ${s}s`,
            leadPacingSeconds: h * 3600 + m * 60 + s,
            mode: config.triggerType || 'interval',
            ...(triggerPayload || {}),
          },
        },
      ];
    }

    case 'webhook_trigger': {
      return [
        {
          json: {
            trigger: 'webhook',
            timestamp,
            receivedAt: timestamp,
            headers: triggerPayload?.headers || {},
            query: triggerPayload?.query || {},
            body: triggerPayload?.body || {},
            rawPayload: triggerPayload || {},
          },
        },
      ];
    }

    default:
      return [{ json: { trigger: type, timestamp } }];
  }
}
