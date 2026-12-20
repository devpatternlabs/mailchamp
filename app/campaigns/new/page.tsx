import React from 'react';
import { CampaignWizard } from '@/components/campaigns/campaign-wizard';

export default function NewCampaignPage() {
  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Broadcast Studio</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Create New Campaign</h1>
      </div>
      <CampaignWizard isEditing={false} />
    </div>
  );
}
