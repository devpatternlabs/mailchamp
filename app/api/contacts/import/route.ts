import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { z } from 'zod';

const ImportSchema = z.object({
  consent_confirmed: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm that all imported contacts gave express marketing consent.' }),
  }),
  source: z.string().default('CSV File Import'),
  rows: z.array(
    z.object({
      email: z.string().email(),
      name: z.string().optional().default(''),
      tag: z.string().optional().default('Imported'),
    })
  ),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req);
    const body = await req.json();
    const validated = ImportSchema.parse(body);

    const existingContacts = await db.getContacts(session.workspaceId);
    const existingEmails = new Set(existingContacts.map((c) => c.email.toLowerCase()));

    let importedCount = 0;
    let skippedDuplicates = 0;
    const errors: string[] = [];

    for (const row of validated.rows) {
      const email = row.email.toLowerCase().trim();
      if (existingEmails.has(email)) {
        skippedDuplicates++;
        continue;
      }

      const nameParts = (row.name || '').trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      await db.createContact({
        workspace_id: session.workspaceId,
        email,
        first_name: firstName,
        last_name: lastName,
        status: 'subscribed',
        tags: row.tag ? [row.tag] : ['Imported'],
        source: validated.source,
        consent_at: new Date().toISOString(),
        consent_source: 'CSV Import with Documented Consent Confirmation',
        consent_evidence: {
          verified: true,
          ip: req.headers.get('x-forwarded-for') || '127.0.0.1',
          timestamp: new Date().toISOString(),
        },
        custom_fields: {},
      });

      existingEmails.add(email);
      importedCount++;
    }

    await db.recordAudit({
      workspace_id: session.workspaceId,
      user_email: session.email,
      action: 'contacts.csv_import',
      entity_type: 'contact_batch',
      metadata: { importedCount, skippedDuplicates, totalRows: validated.rows.length },
    });

    return NextResponse.json({
      success: true,
      importedCount,
      skippedDuplicates,
      totalProcessed: validated.rows.length,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
