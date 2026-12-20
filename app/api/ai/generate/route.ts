import { NextRequest, NextResponse } from 'next/server';
import { generateAICopy } from '@/lib/ai';
import { z } from 'zod';

const AISchema = z.object({
  topic: z.string().min(2),
  tone: z.enum(['engaging', 'professional', 'urgent', 'friendly', 'promotional']).default('engaging'),
  audience: z.string().optional().default('subscribers'),
  type: z.enum(['subject_line', 'email_body', 'full_campaign']).default('full_campaign'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = AISchema.parse(body);
    const result = await generateAICopy(validated);
    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
