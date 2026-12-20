import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const EnrollSchema = z.object({
  contact_id: z.string(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const { contact_id } = EnrollSchema.parse(body);

    const enrollment = await db.enrollContactInFlow(session.workspaceId, params.id, contact_id);
    return NextResponse.json({ success: true, enrollment });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
