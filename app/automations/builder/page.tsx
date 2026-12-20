'use client';

import React from 'react';
import AutomationEditorPage from '../[id]/edit/page';

export const dynamic = 'force-dynamic';

export default function StandaloneWorkflowBuilderPage() {
  return <AutomationEditorPage params={{ id: 'flow-ai-sheets-outreach' }} />;
}