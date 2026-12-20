// BLUEWAVE Enterprise SaaS Type Definitions

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer';
export type PlanTier = 'starter' | 'growth' | 'studio' | 'scale';

export interface User {
  id: string;
  email: string;
  password_hash?: string;
  full_name: string;
  avatar_url?: string;
  is_verified: boolean;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  postal_address: string;
  default_from_name: string;
  default_from_email: string;
  plan: PlanTier;
  monthly_send_limit: number;
  monthly_sends_count: number;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  workspace_id: string;
  user_id: string;
  user_email: string;
  role: WorkspaceRole;
  created_at: string;
}

export interface Invitation {
  id: string;
  workspace_id: string;
  email: string;
  role: WorkspaceRole;
  token: string;
  invited_by: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  expires_at: string;
  created_at: string;
}

export type ContactStatus = 'pending' | 'subscribed' | 'unsubscribed' | 'bounced' | 'complained';

export interface Contact {
  id: string;
  workspace_id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  status: ContactStatus;
  tags: string[];
  consent_source: string;
  consent_timestamp: string;
  consent_evidence: {
    verified: boolean;
    ip?: string;
    userAgent?: string;
    timestamp?: string;
  };
  unsubscribed_at?: string;
  bounce_reason?: string;
  custom_fields: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  workspace_id: string;
  name: string;
  color: string;
  subscriber_count: number;
  created_at: string;
}

export interface SenderDomain {
  id: string;
  workspace_id: string;
  domain: string;
  verification_status: 'pending' | 'verified' | 'failed';
  dkim_token: string;
  spf_record: string;
  dmarc_record: string;
  verified_at?: string;
  created_at: string;
}

export interface EmailProviderConfig {
  id: string;
  workspace_id: string;
  provider_type: 'resend' | 'ses' | 'smtp' | 'sandbox' | 'gmail';
  is_active: boolean;
  sender_name: string;
  sender_email: string;
  // Provider-specific credentials (stored server-side)
  resend_api_key?: string;
  ses_access_key?: string;
  ses_secret_key?: string;
  ses_region?: string;
  smtp_host?: string;
  smtp_port?: number;
  smtp_user?: string;
  smtp_pass?: string;
  smtp_secure?: boolean; // SSL/TLS or STARTTLS
  gmail_oauth_client_id?: string;
  gmail_oauth_client_secret?: string;
  gmail_oauth_refresh_token?: string;
  gmail_oauth_access_token?: string;
  last_test_status?: 'success' | 'failed' | 'pending';
  last_test_error?: string;
  tested_at?: string;
}

export type CampaignStatus = 'draft' | 'scheduled' | 'queued' | 'sending' | 'sent' | 'partially_failed' | 'failed' | 'canceled';

// Visual Drag-and-Drop Email Builder Blocks (Elementor-Style)
export type BlockType =
  | 'heading'
  | 'text'
  | 'image'
  | 'button'
  | 'divider'
  | 'spacer'
  | 'columns'
  | 'logo'
  | 'social'
  | 'product'
  | 'footer'
  | 'html'
  | 'hero_banner'
  | 'offer_box'
  | 'features_grid'
  | 'testimonial';

export interface EmailBlock {
  id: string;
  type: BlockType;
  content: {
    text?: string;
    level?: 'h1' | 'h2' | 'h3';
    imageUrl?: string;
    altText?: string;
    buttonText?: string;
    buttonUrl?: string;
    columns?: Array<{ blocks: EmailBlock[] }>;
    productName?: string;
    productPrice?: string;
    productImageUrl?: string;
    rawHtml?: string;
    badgeText?: string;
    subheading?: string;
    subtitle?: string;
    discountPercent?: string;
    couponCode?: string;
    discountNote?: string;
    caption?: string;
    linkUrl?: string;
    features?: Array<{ icon?: string; title: string; desc: string }>;
    authorName?: string;
    authorRole?: string;
    authorAvatar?: string;
  };
  style: {
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: 'normal' | 'bold' | 'bolder';
    textColor?: string;
    backgroundColor?: string;
    alignment?: 'left' | 'center' | 'right';
    paddingTop?: number;
    paddingBottom?: number;
    paddingLeft?: number;
    paddingRight?: number;
    borderRadius?: number;
    borderWidth?: number;
    borderColor?: string;
    height?: number; // for spacer
  };
}

export interface Campaign {
  id: string;
  workspace_id: string;
  name: string;
  subject: string;
  preview_text: string;
  from_name: string;
  from_email: string;
  segment_id: string;
  segment_rules: Record<string, any>;
  template_id?: string;
  structure_json: {
    blocks: EmailBlock[];
    globalStyle?: {
      backgroundColor?: string;
      canvasColor?: string;
      fontFamily?: string;
    };
  };
  html_body: string;
  text_body: string;
  status: CampaignStatus;
  scheduled_at?: string;
  timezone?: string;
  sent_at?: string;
  total_recipients: number;
  delivered_count: number;
  opened_count: number;
  clicked_count: number;
  bounced_count: number;
  unsubscribed_count: number;
  complained_count: number;
  created_at: string;
  updated_at: string;
}

export type RecipientStatus =
  | 'queued'
  | 'sending'
  | 'accepted'
  | 'delivered'
  | 'opened'
  | 'clicked'
  | 'bounced'
  | 'complained'
  | 'skipped'
  | 'failed';

export interface CampaignRecipient {
  id: string;
  workspace_id: string;
  campaign_id: string;
  contact_id: string;
  status: RecipientStatus;
  provider_message_id?: string;
  unsubscribe_token: string;
  skip_reason?: string;
  last_error?: string;
  accepted_at?: string;
  delivered_at?: string;
  opened_at?: string;
  clicked_at?: string;
  created_at: string;
}

export type EventType =
  | 'accepted'
  | 'delivered'
  | 'deferred'
  | 'opened'
  | 'clicked'
  | 'bounced'
  | 'complained'
  | 'unsubscribed';

export interface EmailEvent {
  id: string;
  workspace_id: string;
  recipient_id?: string;
  provider_event_id: string;
  event_type: EventType;
  payload: Record<string, any>;
  occurred_at: string;
}

export interface EmailMessage {
  id: string;
  workspace_id: string;
  campaign_id?: string;
  recipient_email: string;
  subject: string;
  provider: string;
  provider_message_id?: string;
  status: 'queued' | 'accepted' | 'delivered' | 'rejected' | 'failed';
  is_test: boolean;
  error_message?: string;
  sent_at: string;
}

export interface AutomationNode {
  id: string;
  type: 'trigger' | 'wait' | 'send_email' | 'condition' | 'action' | 'exit';
  data: {
    label: string;
    description?: string;
    config?: Record<string, any>;
  };
  position?: { x: number; y: number };
}

export interface AutomationEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface AutomationFlow {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  trigger_type:
    | 'subscriber_joins'
    | 'form_submitted'
    | 'tag_added'
    | 'campaign_link_clicked'
    | 'contact_updated'
    | 'scheduled_date'
    | 'google_sheets_sync';
  trigger_config: Record<string, any>;
  status: 'draft' | 'active' | 'paused';
  current_version: number;
  graph: {
    nodes: AutomationNode[];
    edges: AutomationEdge[];
  };
  created_at: string;
  updated_at: string;
}

export interface AutomationRun {
  id: string;
  workspace_id: string;
  flow_id: string;
  contact_id: string;
  flow_version: number;
  current_node?: string;
  status: 'active' | 'completed' | 'paused' | 'failed' | 'cancelled';
  started_at: string;
  updated_at: string;
}

export interface AutomationStepRun {
  id: string;
  run_id: string;
  node_id: string;
  action_type: string;
  result_status: 'success' | 'failed' | 'waiting' | 'skipped';
  output_data?: Record<string, any>;
  executed_at: string;
}

export interface Suppression {
  workspace_id: string;
  email: string;
  reason: 'unsubscribe' | 'hard_bounce' | 'complaint' | 'manual';
  evidence?: string;
  created_at: string;
}

export interface Template {
  id: string;
  workspace_id?: string; // null for global standard templates
  name: string;
  category: string;
  description: string;
  thumbnail_url?: string;
  subject_default: string;
  structure_json: {
    blocks: EmailBlock[];
    globalStyle?: any;
  };
  html_content: string;
  is_system: boolean;
  created_at: string;
  updated_at: string;
}

export interface Segment {
  id: string;
  workspace_id: string;
  name: string;
  description: string;
  match_type: 'all' | 'any';
  conditions: Array<{
    field: string;
    operator: string;
    value: any;
  }>;
  cached_count: number;
  created_at: string;
  updated_at: string;
}

export interface Form {
  id: string;
  workspace_id: string;
  title: string;
  subtitle: string;
  button_text: string;
  tag_to_apply: string;
  double_opt_in: boolean;
  submissions_count: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  workspace_id: string;
  user_email: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  metadata: Record<string, any>;
  created_at: string;
}
