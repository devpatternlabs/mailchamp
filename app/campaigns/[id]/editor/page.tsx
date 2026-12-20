import React from 'react';
import Link from 'next/link';
import { db } from '@/lib/db';
import { DragDropEmailBuilder } from '@/components/editor/drag-drop-email-builder';
import { getTemplateBlocks } from '@/packages/email/template-library';

export const dynamic = 'force-dynamic';

export default async function CampaignEditorPage({ params }: { params?: { id?: string } }) {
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

  const initialBlocks =
    campaign.structure_json?.blocks &&
    Array.isArray(campaign.structure_json.blocks) &&
    campaign.structure_json.blocks.length > 0
      ? campaign.structure_json.blocks
      : getTemplateBlocks({
          name: campaign.name || campaign.subject,
          html_content: campaign.html_body,
          structure_json: campaign.structure_json,
        });

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-slate-100">
      <DragDropEmailBuilder
        campaignId={campaign.id}
        initialBlocks={initialBlocks}
        initialSubject={campaign.subject || campaign.name}
        backUrl={`/campaigns/${campaign.id}/edit`}
      />
    </div>
  );
}
