import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const SegmentSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional().default(''),
  match_type: z.enum(['all', 'any']).default('all'),
  conditions: z.array(
    z.object({
      field: z.string(),
      operator: z.string(),
      value: z.any(),
    })
  ).default([]),
});

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const segments = await db.getSegments(session.workspaceId);
  return NextResponse.json({ success: true, segments });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = SegmentSchema.parse(body);

    const segment = await db.createSegment({
      workspace_id: session.workspaceId,
      name: validated.name,
      description: validated.description,
      match_type: validated.match_type,
      conditions: validated.conditions as any,
    });

    return NextResponse.json({ success: true, segment }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
