// TypeScript Data Types for Bluewave AI Email Outreach System
export type OutreachContactStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'DRAFT'
  | 'SENT'
  | 'FAILED'
  | 'UNKNOWN'
  | 'SYNC_PENDING'
  | 'SKIPPED'
  | 'UNSUBSCRIBED';

export type OutreachCampaignStatus = 'draft' | 'active' | 'paused' | 'completed';
export type CampaignApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface OutreachCampaign {
  id: string;
  workflow_id: string;
  sender_connection_id?: string;
  campaign_status: OutreachCampaignStatus;
  approval_status: CampaignApprovalStatus;
  min_send_interval_ms: number; // 10,000 ms (10 seconds default)
  next_allowed_send_at: string;
  daily_send_limit: number;
  sent_today: number;
  email_prompt?: string;
  created_at: string;
  updated_at: string;
}

export interface OutreachContact {
  id: string;
  campaign_id: string;
  source_contact_id?: string;
  source_row_reference: number;
  normalized_email: string;
  name?: string;
  company?: string;
  info?: string;
  website?: string;
  status: OutreachContactStatus;
  sync_status?: 'SYNCED' | 'SYNC_PENDING' | 'SYNC_FAILED';
  processing_started_at?: string | null;
  last_attempt_at?: string | null;
  sent_at?: string | null;
  gmail_message_id?: string | null;
  subject?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedEmailRecord {
  id: string;
  contact_id: string;
  subject: string;
  html_body: string;
  text_body: string;
  generation_model: string;
  prompt_tokens?: number;
  candidate_tokens?: number;
  created_at: string;
}

export interface EmailSendAttempt {
  id: string;
  campaign_id: string;
  contact_id: string;
  generated_email_id?: string;
  mime_message_id?: string;
  gmail_message_id?: string;
  status: 'SUBMITTED' | 'DELIVERED' | 'FAILED' | 'UNKNOWN';
  attempted_at: string;
  completed_at?: string;
  error_message?: string | null;
}

export interface GoogleSheetSourceConfig {
  id: string;
  workflow_id: string;
  spreadsheet_id: string;
  sheet_tab_id?: string;
  sheet_name?: string;
  column_mapping: Record<string, string>;
  last_sync_at?: string;
}

export interface GoogleConnectionRecord {
  id: string;
  workspace_id: string;
  google_account_email: string;
  encrypted_refresh_token: string;
  scopes: string[];
  connection_status: 'connected' | 'disconnected' | 'expired' | 'revoked';
  created_at: string;
  updated_at: string;
}

export interface ContactSuppressionRecord {
  id: string;
  workspace_id: string;
  normalized_email: string;
  reason: 'unsubscribed' | 'bounced' | 'complaint' | 'manual';
  created_at: string;
}

export interface OutreachTickResult {
  workflowId: string;
  campaignId: string;
  status: 'sent' | 'draft_created' | 'idle' | 'pacing_wait' | 'limit_reached' | 'paused' | 'error';
  contact?: OutreachContact | null;
  message?: string;
  nextAllowedSendAt?: string;
  error?: string;
}
