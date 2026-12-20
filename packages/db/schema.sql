-- ==============================================================================
-- BLUEWAVE MARKETING STUDIO — FULL PRODUCTION DATABASE SCHEMA
-- Target Database: PostgreSQL 15+ / Supabase with Row Level Security (RLS)
-- ==============================================================================

create extension if not exists pgcrypto;

-- 1. Users (Auth Profile mirror)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text,
  full_name text,
  avatar_url text,
  is_verified boolean not null default false,
  verification_token text,
  reset_password_token text,
  reset_password_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workspaces (Multi-tenant partition)
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  postal_address text not null,
  default_from_name text default 'Bluewave Team',
  default_from_email text default 'newsletter@bluewave.mail',
  plan text not null default 'studio' check (plan in ('starter', 'growth', 'studio', 'scale')),
  monthly_send_limit integer not null default 50000,
  monthly_sends_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Workspace Members (RBAC: owner, admin, editor, viewer)
create table if not exists workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  user_email text not null,
  role text not null check (role in ('owner', 'admin', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- 4. Invitations
create table if not exists invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'editor', 'viewer')),
  token text not null unique,
  invited_by text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'expired', 'revoked')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- 5. Contacts (Audience CRM)
create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  phone text,
  status text not null default 'subscribed' check (status in ('pending', 'subscribed', 'unsubscribed', 'bounced', 'complained')),
  tags text[] not null default '{}',
  consent_source text not null default 'Double Opt-In Form',
  consent_timestamp timestamptz not null default now(),
  consent_evidence jsonb not null default '{"verified": true, "ip": "127.0.0.1"}'::jsonb,
  unsubscribed_at timestamptz,
  bounce_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id, email)
);

-- 6. Contact Custom Fields
create table if not exists contact_custom_fields (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  field_key text not null,
  field_value text,
  created_at timestamptz not null default now(),
  unique(contact_id, field_key)
);

-- 7. Tags
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  color text default '#155DFC',
  subscriber_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique(workspace_id, name)
);

-- 8. Contact Tags (Junction)
create table if not exists contact_tags (
  contact_id uuid not null references contacts(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (contact_id, tag_id)
);

-- 9. Segments
create table if not exists segments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  description text default '',
  match_type text not null default 'all' check (match_type in ('all', 'any')),
  conditions jsonb not null default '[]'::jsonb,
  cached_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Forms (Opt-In Signup Widgets)
create table if not exists forms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  subtitle text default '',
  button_text text not null default 'Subscribe',
  tag_to_apply text default 'Website Signup',
  double_opt_in boolean not null default true,
  submissions_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. Templates (Email Template Library)
create table if not exists templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references workspaces(id) on delete cascade, -- null indicates system standard template
  name text not null,
  category text not null,
  description text default '',
  thumbnail_url text,
  subject_default text default '',
  structure_json jsonb not null default '{"blocks":[]}'::jsonb,
  html_content text not null,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. Sender Domains (DKIM, SPF, DMARC)
create table if not exists sender_domains (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  domain text not null,
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'failed')),
  dkim_token text not null,
  spf_record text not null,
  dmarc_record text not null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique(workspace_id, domain)
);

-- 13. Email Provider Settings (Resend, SES, SMTP)
create table if not exists email_provider_settings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  provider_type text not null check (provider_type in ('resend', 'ses', 'smtp', 'sandbox')),
  is_active boolean not null default true,
  credentials_encrypted text not null, -- server-side protected credentials
  sender_name text not null default 'Bluewave Studio',
  sender_email text not null,
  last_test_status text check (last_test_status in ('success', 'failed', 'pending')),
  last_test_error text,
  tested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. Campaigns
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  subject text not null,
  preview_text text default '',
  from_name text not null,
  from_email text not null,
  segment_id text default 'all',
  segment_rules jsonb not null default '{}'::jsonb,
  template_id text,
  structure_json jsonb not null default '{"blocks":[]}'::jsonb,
  html_body text not null,
  text_body text not null,
  status text not null default 'draft' check(status in ('draft', 'scheduled', 'queued', 'sending', 'sent', 'partially_failed', 'failed', 'canceled')),
  scheduled_at timestamptz,
  timezone text default 'UTC',
  sent_at timestamptz,
  total_recipients integer not null default 0,
  delivered_count integer not null default 0,
  opened_count integer not null default 0,
  clicked_count integer not null default 0,
  bounced_count integer not null default 0,
  unsubscribed_count integer not null default 0,
  complained_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 15. Campaign Recipients (Atomic Send Ledger)
create table if not exists campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued', 'sending', 'accepted', 'delivered', 'opened', 'clicked', 'bounced', 'complained', 'skipped', 'failed')),
  provider_message_id text,
  unsubscribe_token text not null unique,
  skip_reason text,
  last_error text,
  accepted_at timestamptz,
  delivered_at timestamptz,
  opened_at timestamptz,
  clicked_at timestamptz,
  created_at timestamptz not null default now(),
  unique(campaign_id, contact_id)
);

-- 16. Campaign Schedules
create table if not exists campaign_schedules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  run_at timestamptz not null,
  timezone text not null default 'UTC',
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- 17. Email Messages (Individual Provider Outbound Record)
create table if not exists email_messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  campaign_id uuid references campaigns(id) on delete cascade,
  recipient_email text not null,
  subject text not null,
  provider text not null,
  provider_message_id text,
  status text not null check (status in ('queued', 'accepted', 'delivered', 'rejected', 'failed')),
  is_test boolean not null default false,
  error_message text,
  sent_at timestamptz not null default now()
);

-- 18. Email Events (Webhooks & Telemetry)
create table if not exists email_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  recipient_id uuid references campaign_recipients(id) on delete cascade,
  provider_event_id text not null unique,
  event_type text not null check (event_type in ('accepted', 'delivered', 'deferred', 'bounced', 'complained', 'opened', 'clicked', 'unsubscribed')),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

-- 19. Automation Flows (Visual Workflows)
create table if not exists automation_flows (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  description text default '',
  trigger_type text not null check (trigger_type in ('subscriber_joins', 'form_submitted', 'tag_added', 'campaign_link_clicked', 'contact_updated', 'scheduled_date')),
  trigger_config jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'paused')),
  current_version integer not null default 1,
  graph jsonb not null default '{"nodes":[],"edges":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 20. Automation Versions
create table if not exists automation_versions (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references automation_flows(id) on delete cascade,
  version integer not null,
  graph jsonb not null,
  published_at timestamptz not null default now(),
  published_by text not null
);

-- 21. Automation Runs (Contact Enrollments)
create table if not exists automation_runs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  flow_id uuid not null references automation_flows(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  flow_version integer not null,
  current_node text,
  status text not null default 'active' check (status in ('active', 'completed', 'paused', 'failed', 'cancelled')),
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(flow_id, contact_id, flow_version)
);

-- 22. Automation Step Runs (Execution Ledger)
create table if not exists automation_step_runs (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references automation_runs(id) on delete cascade,
  node_id text not null,
  action_type text not null,
  result_status text not null check (result_status in ('success', 'failed', 'waiting', 'skipped')),
  output_data jsonb default '{}'::jsonb,
  executed_at timestamptz not null default now()
);

-- 23. Unsubscribes
create table if not exists unsubscribes (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  contact_id uuid references contacts(id) on delete cascade,
  email text not null,
  campaign_id uuid references campaigns(id) on delete set null,
  reason text default 'User requested unsubscribe',
  unsubscribed_at timestamptz not null default now()
);

-- 24. Suppressions (Mandatory Bounce & Abuse Guardrail)
create table if not exists suppressions (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email text not null,
  reason text not null check (reason in ('unsubscribe', 'hard_bounce', 'complaint', 'manual')),
  evidence text,
  created_at timestamptz not null default now(),
  primary key(workspace_id, email)
);

-- 25. Subscriptions & Billing
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text not null default 'studio',
  status text not null default 'active',
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- 26. Audit Logs
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_email text not null,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes for ultra-high performance
create index if not exists idx_contacts_ws_status on contacts(workspace_id, status);
create index if not exists idx_contacts_ws_email on contacts(workspace_id, email);
create index if not exists idx_campaigns_ws_status on campaigns(workspace_id, status);
create index if not exists idx_recipients_camp_status on campaign_recipients(campaign_id, status);
create index if not exists idx_recipients_unsub_token on campaign_recipients(unsubscribe_token);
create index if not exists idx_events_recipient on email_events(recipient_id);
create index if not exists idx_suppressions_ws_email on suppressions(workspace_id, email);
create index if not exists idx_audit_ws_created on audit_logs(workspace_id, created_at desc);

-- Enable Row Level Security (RLS) on all multi-tenant tables
alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table invitations enable row level security;
alter table contacts enable row level security;
alter table contact_custom_fields enable row level security;
alter table tags enable row level security;
alter table segments enable row level security;
alter table forms enable row level security;
alter table templates enable row level security;
alter table sender_domains enable row level security;
alter table email_provider_settings enable row level security;
alter table campaigns enable row level security;
alter table campaign_recipients enable row level security;
alter table campaign_schedules enable row level security;
alter table email_messages enable row level security;
alter table email_events enable row level security;
alter table automation_flows enable row level security;
alter table automation_versions enable row level security;
alter table automation_runs enable row level security;
alter table automation_step_runs enable row level security;
alter table unsubscribes enable row level security;
alter table suppressions enable row level security;
alter table subscriptions enable row level security;
alter table audit_logs enable row level security;
