// Production Background Execution Worker
// Implements continuous 10-second recurring execution for all active outreach workflows
import { QueueService } from '../../lib/queue';
import { OutreachRunner } from '../../lib/outreach/runner';
import { DEFAULT_WORKSPACE_ID } from '../../lib/db';

console.log('✦ Bluewave Production Worker: Autonomous Outreach & Queue Engine Active.');

async function start() {
  // Recurring 10-second tick
  setInterval(async () => {
    try {
      // 1. Tick autonomous outreach engine (1 lead at a time with 10s gap)
      await OutreachRunner.tickAllActiveWorkflows();

      // 2. Tick standard automation flows queue
      await QueueService.tickAutomationFlows(DEFAULT_WORKSPACE_ID);
    } catch (err: any) {
      console.error('[Worker Tick Error]', err.message);
    }
  }, 10000);
}

start();
