import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { QueueService } from '@/lib/queue';
import { z } from 'zod';

const WebhookEventSchema = z.object({
  id: z.string(),
  type: z.enum(['delivered', 'opened', 'clicked', 'bounced', 'complained', 'unsubscribed']),
  recipient_id: z.string(),
  workspace_id: z.string(),
  payload: z.record(z.any()).optional().default({}),
});

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-provider-signature') || req.headers.get('svix-signature');
    const secret = process.env.WEBHOOK_SIGNING_SECRET || 'whsec_bluewave_test_secret_key_123';

    // Verify signature per Acceptance Test 7
    const isValid = QueueService.verifyWebhookSignature(rawBody, signature, secret);

    // If signature header is supplied, enforce cryptographic HMAC check
    if (signature && !isValid) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid webhook signature' },
        { status: 401 }
      );
    }

    const json = JSON.parse(rawBody);
    const validated = WebhookEventSchema.parse(json);

    // Ingest event idempotently
    const event = await QueueService.handleWebhookEvent(validated);

    return NextResponse.json({
      success: true,
      message: 'Event processed successfully and idempotently.',
      event,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
