import { redirect } from 'next/navigation';

export default function AutomationViewPage({ params }: { params?: { id?: string } }) {
  const flowId = params?.id || 'flow-ai-sheets-outreach';
  redirect(`/automations/${flowId}/builder`);
}
