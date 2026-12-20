import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { DragDropEmailBuilder } from '@/components/editor/drag-drop-email-builder';
import { getTemplateBlocks, STARTER_TEMPLATES } from '@/packages/email/template-library';
import { EmailBlock } from '@/packages/types';

export const dynamic = 'force-dynamic';

export default async function EditTemplatePage({ params }: { params?: { id?: string } }) {
  const templateId = params?.id || 'tmpl-promo-bluewave-exclusive';
  let template = await db.getTemplate(templateId);
  if (!template) {
    template = (STARTER_TEMPLATES.find((t) => t.id === templateId) as any) || null;
  }
  if (!template) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white rounded-2xl border border-bluewave-100 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-navy">Template Not Found</h2>
        <p className="text-xs text-slate-500">
          The email template you requested could not be located.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/templates" className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700">
            View All Templates
          </Link>
          <Link href="/templates/new" className="px-4 py-2 rounded-lg border border-slate-200 text-navy font-semibold text-xs hover:bg-slate-50">
            Create Template
          </Link>
        </div>
      </div>
    );
  }

  const initialBlocks = getTemplateBlocks(template);

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-100">
      <DragDropEmailBuilder
        templateId={template.id}
        initialBlocks={initialBlocks}
        initialSubject={template.name}
        backUrl="/templates"
      />
    </div>
  );
}
