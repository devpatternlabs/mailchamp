import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { executeTriggerNode } from '@/lib/workflow/executors/trigger';
import { executeGoogleSheetsNode } from '@/lib/workflow/executors/sheets';
import { executeFilterNode } from '@/lib/workflow/executors/filter';
import { executeAiNode } from '@/lib/workflow/executors/ai';
import { executeGmailNode } from '@/lib/workflow/executors/gmail';
import {
  executeIfNode,
  executeSetDataNode,
  executeWaitNode,
  executeSplitBatchesNode,
  executeHttpRequestNode,
} from '@/lib/workflow/executors/logic';
import { WorkflowItem } from '@/lib/workflow/types';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json();

    const nodeType = body.nodeType;
    const config = body.config || {};
    const inputItems: WorkflowItem[] = body.inputItems && Array.isArray(body.inputItems) && body.inputItems.length > 0
      ? body.inputItems
      : [
          {
            json: {
              name: 'Sarah Jenkins',
              company: 'Apex Digital Inc',
              email: 'sarah.apex@example.com',
              website: 'https://apexdigital.example.com',
              service: 'Lead Acquisition Automation',
              business_info: 'B2B marketing agency scaling outbound lead funnels',
              status: 'PENDING',
            },
          },
        ];

    const startMs = Date.now();
    let outputItems: WorkflowItem[] = [];
    let summary = '';

    switch (nodeType) {
      case 'manual_trigger':
      case 'schedule_trigger':
      case 'webhook_trigger':
      case 'trigger':
        outputItems = await executeTriggerNode(nodeType, config, body.triggerPayload);
        summary = `Trigger generated ${outputItems.length} test item(s)`;
        break;

      case 'google_sheets':
        outputItems = await executeGoogleSheetsNode(inputItems, config);
        summary = `Processed ${outputItems.length} spreadsheet item(s)`;
        break;

      case 'filter':
        outputItems = await executeFilterNode(inputItems, config, session.workspaceId);
        summary = `Filtered: ${outputItems.length} of ${inputItems.length} passed`;
        break;

      case 'gemini_ai':
        outputItems = await executeAiNode(inputItems, config);
        summary = `AI generated personalization for ${outputItems.length} item(s)`;
        break;

      case 'gmail':
        outputItems = await executeGmailNode(inputItems, config, {
          workspaceId: session.workspaceId,
          executionId: `test_node_${Date.now()}`,
          isTestRun: true,
          allowRealSend: Boolean(body.allowRealSend),
          testRecipientOverride: body.testRecipientOverride,
        });
        summary = `Gmail processed ${outputItems.length} item(s)`;
        break;

      case 'if_condition': {
        const { trueItems, falseItems } = executeIfNode(inputItems, config);
        outputItems = trueItems;
        summary = `Evaluated: ${trueItems.length} TRUE, ${falseItems.length} FALSE`;
        break;
      }

      case 'set_data':
        outputItems = executeSetDataNode(inputItems, config);
        summary = `Transformed ${outputItems.length} item(s)`;
        break;

      case 'wait':
      case 'delay':
        outputItems = await executeWaitNode(inputItems, config, true);
        summary = `Delay completed`;
        break;

      case 'split_batches':
        outputItems = executeSplitBatchesNode(inputItems, config);
        summary = `Split into ${outputItems.length} item(s)`;
        break;

      case 'http_request':
        outputItems = await executeHttpRequestNode(inputItems, config);
        summary = `HTTP request completed`;
        break;

      default:
        outputItems = inputItems;
        summary = `Passthrough`;
    }

    const durationMs = Date.now() - startMs;

    return NextResponse.json({
      success: true,
      outputItems,
      durationMs,
      summary,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
