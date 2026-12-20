// Persistent Background Worker for Campaign Sends and Automation Journeys
const fs = require('fs');
const path = require('path');

console.log('✦ Bluewave Background Worker Service initialized.');
console.log('Listening for scheduled campaigns, queue tasks, and automation journeys...\n');

const DB_FILE = path.join(process.cwd(), '.data', 'bluewave_db.json');

async function tick() {
  if (!fs.existsSync(DB_FILE)) return;

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const data = JSON.parse(raw);
    let changed = false;

    // 1. Check for scheduled campaigns whose scheduled_at <= now
    const now = Date.now();
    for (const camp of data.campaigns) {
      if (camp.status === 'scheduled' && camp.scheduled_at) {
        const schedTime = new Date(camp.scheduled_at).getTime();
        if (schedTime <= now) {
          console.log(`[Worker] Executing scheduled campaign: "${camp.name}" (${camp.id})`);
          camp.status = 'completed';
          camp.sent_at = new Date().toISOString();

          // Snapshot recipients
          const wsContacts = data.contacts.filter(c => c.workspace_id === camp.workspace_id && c.status === 'subscribed');
          const suppressed = new Set(data.suppressions.filter(s => s.workspace_id === camp.workspace_id).map(s => s.email.toLowerCase()));

          let delivered = 0;
          for (const c of wsContacts) {
            if (suppressed.has(c.email.toLowerCase())) continue;
            data.campaign_recipients.push({
              id: `recip-worker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              workspace_id: camp.workspace_id,
              campaign_id: camp.id,
              contact_id: c.id,
              status: 'delivered',
              provider_message_id: `msg-worker-${Date.now()}`,
              unsubscribe_token: `unsub-${Date.now()}-${c.id}`,
              delivered_at: new Date().toISOString(),
              created_at: new Date().toISOString()
            });
            delivered++;
          }
          camp.total_recipients = wsContacts.length;
          camp.delivered_count = delivered;
          changed = true;
          console.log(`[Worker] Delivered to ${delivered} recipients.`);
        }
      }
    }

    // 2. Automation Flows step tick
    for (const flow of data.automation_flows) {
      if (flow.status === 'active') {
        const enrollments = data.automation_enrollments.filter(e => e.flow_id === flow.id && e.status === 'active');
        for (const enr of enrollments) {
          // If in progress, step through
          const current = enr.current_node;
          const outEdge = flow.graph.edges.find(e => e.source === current);
          if (outEdge) {
            enr.current_node = outEdge.target;
            const targetNode = flow.graph.nodes.find(n => n.id === outEdge.target);
            enr.execution_log.push({
              node_id: outEdge.target,
              action: `stepped_to_${targetNode ? targetNode.type : 'step'}`,
              timestamp: new Date().toISOString()
            });
            changed = true;
          } else {
            enr.status = 'completed';
            changed = true;
          }
        }
      }
    }

    if (changed) {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('[Worker Error]', err.message);
  }
}

// Tick every 5 seconds
const interval = setInterval(tick, 5000);

process.on('SIGINT', () => {
  clearInterval(interval);
  console.log('\nWorker shut down gracefully.');
  process.exit(0);
});
