'use client';

import React from 'react';
import { DragDropEmailBuilder } from '@/components/editor/drag-drop-email-builder';
import { useRouter } from 'next/navigation';
import { EmailBlock } from '@/packages/types';

export default function NewTemplatePage() {
  const router = useRouter();

  const handleSave = async (blocks: EmailBlock[], html: string) => {
    const templateName = prompt('Enter a name for this new template:', 'Custom Template') || 'Custom Template';
    const category = prompt('Enter category (e.g. Welcome Emails, Newsletters, Promotional Offers):', 'Newsletters') || 'Newsletters';

    const res = await fetch('/api/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: templateName,
        category,
        structure_json: { blocks },
        html_content: html,
      }),
    });

    if (res.ok) {
      alert('Template saved successfully!');
      router.push('/templates');
    } else {
      const err = await res.json();
      alert(`Error saving template: ${err.error || 'Unknown error'}`);
    }
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-100">
      <DragDropEmailBuilder
        initialSubject="New Email Template"
        onSave={handleSave}
        backUrl="/templates"
      />
    </div>
  );
}
