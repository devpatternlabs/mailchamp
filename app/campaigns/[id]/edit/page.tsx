import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { CampaignWizard } from '@/components/campaigns/campaign-wizard';

export const dynamic = 'force-dynamic';

export default async function EditCampaignPage({ params }: { params?: { id?: string } }) {
  const campaignId = params?.id || '';
  const campaign = campaignId ? await db.getCampaign(campaignId) : null;
  if (!campaign) {
    return (
      <div className="max-w-md mx-auto my-12 text-center p-8 bg-white rounded-2xl border border-bluewave-100 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-navy">Campaign Not Found</h2>
        <p className="text-xs text-slate-500">
          The campaign you requested for editing could not be located.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link href="/campaigns" className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700">
            View All Campaigns
          </Link>
          <Link href="/campaigns/new" className="px-4 py-2 rounded-lg border border-slate-200 text-navy font-semibold text-xs hover:bg-slate-50">
            Create Campaign
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Editing Campaign</span>
        <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">{campaign.name}</h1>
      </div>
      <CampaignWizard initialData={campaign} isEditing={true} />
    </div>
  );
}
