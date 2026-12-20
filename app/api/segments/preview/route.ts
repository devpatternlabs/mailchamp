import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const PreviewSchema = z.object({
  match_type: z.enum(['all', 'any']).default('all'),
  conditions: z.array(
    z.object({
      field: z.string(),
      operator: z.string(),
      value: z.any(),
    })
  ).default([]),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = PreviewSchema.parse(body);

    const contacts = await db.getContacts(session.workspaceId);

    const matched = contacts.filter((c) => {
      if (!validated.conditions.length) return true;

      const results = validated.conditions.map((cond) => {
        if (cond.field === 'tag') {
          return c.tags.includes(cond.value);
        }
        if (cond.field === 'status') {
          return c.status === cond.value;
        }
        if (cond.field === 'email') {
          return c.email.toLowerCase().includes(String(cond.value).toLowerCase());
        }
        return true;
      });

      return validated.match_type === 'all' ? results.every(Boolean) : results.some(Boolean);
    });

    return NextResponse.json({
      success: true,
      count: matched.length,
      sample: matched.slice(0, 5).map((c) => ({
        id: c.id,
        email: c.email,
        name: `${c.first_name} ${c.last_name}`.trim(),
        tags: c.tags,
        status: c.status,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
