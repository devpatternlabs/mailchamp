# BLUEWAVE — Production Email Marketing SaaS Build Guide

A clean-room Mailchimp-like marketing platform, styled in premium blue. The supplied `bluewave_marketing_prototype.html` is a **local demo**, not a working ESP.

## 1. Feature list

- Auth: signup, login, verification, reset, MFA, workspace switching, role-based permissions.
- Audiences: opt-in forms with proof, deduplication, unsubscribe, suppression, contact tags, consent histories, CSV import with preview and validation.
- Segments: query builder with AND/OR, filtering by tags, opt-in status, events, dates, campaign engagement, and custom fields.
- Campaigns: draft, template editor, HTML + text, spam checks, sender verify, test-send, schedule, cancel, send, archive, duplicate, A/B testing.
- Automation: event triggers, waits, action nodes, branching, per-contact execution history, idempotent processing, retries, pausing and editing safety.
- Analytics: sent, provider accepted, delivered, bounced, complained, unsubscribed, clicks, approximate opens, conversions with attribution caveats.
- Admin: per-workspace quotas, abuse detection, bounce rate thresholds, billing, sending domain verification, webhook secret configuration, audit logs.

## 2. Stack

- Next.js App Router + TypeScript + Tailwind + shadcn/ui + Lucide; React Flow for journeys; GrapesJS/MJML for email HTML editing.
- Supabase PostgreSQL and Auth; Supabase Storage. Tenant-specific RLS is mandatory.
- Redis + BullMQ workers running in a persistent service, not in a short-lived browser request.
- Resend or Amazon SES for sending, verified domains and webhook events.
- Razorpay / Stripe for subscription billing. Use provider verification of webhooks.

## 3. Directory structure

```text
bluewave/
  apps/
    web/
      app/(auth)/login/page.tsx
      app/(app)/dashboard/page.tsx
      app/(app)/campaigns/page.tsx
      app/(app)/campaigns/[id]/edit/page.tsx
      app/(app)/audience/page.tsx
      app/(app)/segments/page.tsx
      app/(app)/automations/page.tsx
      app/(app)/templates/page.tsx
      app/(app)/analytics/page.tsx
      app/(app)/settings/domains/page.tsx
      app/api/campaigns/route.ts
      app/api/contacts/route.ts
      app/api/sending/route.ts
      app/api/webhooks/email/route.ts
      app/api/unsubscribe/[token]/route.ts
      components/layout/sidebar.tsx
      components/editor/email-builder.tsx
      components/automation/flow-canvas.tsx
      lib/auth.ts
      lib/db.ts
      lib/permission.ts
    worker/
      src/index.ts
      src/jobs/send-campaign.ts
      src/jobs/execute-journey.ts
      src/jobs/process-webhook.ts
  packages/
    db/schema.sql
    types/index.ts
    email/render.ts
    email/personalize.ts
  .env.example
```

## 4. PostgreSQL starter schema

```sql
create extension if not exists pgcrypto;

create table workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);
create table workspace_members (
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','viewer')),
  primary key (workspace_id,user_id)
);
create table contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  status text not null default 'pending' check (status in ('pending','subscribed','unsubscribed','bounced','complained')),
  tags text[] not null default '{}',
  source text,
  consent_at timestamptz,
  consent_source text,
  consent_evidence jsonb,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id,email)
);
create table sender_domains (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  domain text not null,
  verification_status text not null default 'pending',
  verified_at timestamptz,
  unique(workspace_id,domain)
);
create table campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  name text not null,
  subject text not null,
  from_name text not null,
  from_email text not null,
  segment_rules jsonb not null default '{}'::jsonb,
  html_body text not null,
  text_body text not null,
  status text not null default 'draft' check(status in ('draft','scheduled','sending','completed','paused','cancelled')),
  scheduled_at timestamptz,
  created_at timestamptz not null default now()
);
create table campaign_recipients (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  campaign_id uuid not null references campaigns(id),
  contact_id uuid not null references contacts(id),
  status text not null default 'queued',
  provider_message_id text,
  last_error text,
  created_at timestamptz not null default now(),
  unique(campaign_id,contact_id)
);
create table sending_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  recipient_id uuid not null references campaign_recipients(id),
  provider_event_id text not null unique,
  event_type text not null,
  payload jsonb not null,
  occurred_at timestamptz not null
);
create table automation_flows (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  name text not null,
  status text not null default 'draft',
  version integer not null default 1,
  graph jsonb not null default '{"nodes":[],"edges":[]}'::jsonb,
  created_at timestamptz not null default now()
);
create table automation_enrollments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id),
  flow_id uuid not null references automation_flows(id),
  contact_id uuid not null references contacts(id),
  flow_version integer not null,
  current_node text,
  status text not null default 'active',
  started_at timestamptz not null default now(),
  unique(flow_id,contact_id,flow_version)
);
create table suppressions (
  workspace_id uuid not null references workspaces(id),
  email text not null,
  reason text not null,
  created_at timestamptz not null default now(),
  primary key(workspace_id,email)
);
create index idx_contacts_workspace_status on contacts(workspace_id,status);
create index idx_campaigns_workspace_status on campaigns(workspace_id,status);
create index idx_recipients_campaign_status on campaign_recipients(campaign_id,status);

-- Enable row-level security. Policies for each table must be applied
-- before granting any authenticated user access.
alter table workspaces enable row level security;
alter table workspace_members enable row level security;
alter table contacts enable row level security;
alter table sender_domains enable row level security;
alter table campaigns enable row level security;
alter table campaign_recipients enable row level security;
alter table sending_events enable row level security;
alter table automation_flows enable row level security;
alter table automation_enrollments enable row level security;
alter table suppressions enable row level security;
-- Example read policy. Repeat appropriate read/write policies for other tables;
-- ensure membership policies themselves avoid recursive RLS evaluation.
create policy "contacts tenant read" on contacts for select to authenticated
using (exists (
  select 1 from workspace_members m
  where m.workspace_id = contacts.workspace_id and m.user_id = auth.uid()
));
```

**Schema caveat:** This schema is a starting point, not a full secure migration. It enables RLS but does not include complete write policies, membership bootstrap, triggers, field encryption, idempotency ledger or billing. Implement those before production launch.

## 5. Core REST API contract

| Method | Route | Purpose |
| --- | --- | --- |
| POST | /api/workspaces | Create workspace and owner membership |
| GET/POST | /api/contacts | Paginate/list and create a consented contact |
| POST | /api/contacts/import | Validate + async import permitted contacts |
| POST | /api/forms/:id/subscribe | Record signup and send double-opt-in confirmation |
| POST | /api/contacts/:id/unsubscribe | Create suppression and stop enrollments |
| POST | /api/segments/preview | Count contacts matching validated rules |
| GET/POST | /api/campaigns | List/create campaign |
| PATCH | /api/campaigns/:id | Update draft campaign |
| POST | /api/campaigns/:id/test | Send test email to verified workspace operator |
| POST | /api/campaigns/:id/schedule | Validate, set timestamp, enqueue |
| POST | /api/campaigns/:id/send | Validate, snapshot recipients, enqueue |
| POST | /api/campaigns/:id/cancel | Cancel pending sends where possible |
| POST | /api/automations | Create versioned flow |
| POST | /api/automations/:id/activate | Validate graph, activate |
| POST | /api/webhooks/email | Verify provider signature, store event, process safely |
| GET | /api/analytics/campaigns/:id | Return aggregated events |

All routes require server-side auth, workspace membership validation, input schema validation (e.g. Zod) and quota checks. Ignore user-supplied workspace IDs not authorized for the authenticated user.

## 6. Sending logic — example worker pseudocode

```ts
async function sendCampaignRecipient(job: {
  workspaceId: string; campaignId: string; recipientId: string;
}) {
  // Authenticate worker access to the exact tenant and recipient.
  // Make an atomic claim with a per-recipient idempotency key.
  const claim = await db.claimRecipientForSend(job);
  if (!claim) return; // already sent, cancelled, or claimed

  // Recheck immediately before delivery, not only during scheduling.
  const contact = await db.getContact(claim.contactId);
  const blocked = await db.isSuppressed(job.workspaceId, contact.email);
  if (contact.status !== 'subscribed' || blocked) {
    await db.markSkipped(claim.id, 'unsubscribed_or_suppressed');
    return;
  }

  const campaign = await db.getCampaign(claim.campaignId);
  if (campaign.status !== 'sending') {
    await db.markSkipped(claim.id, 'campaign_not_active');
    return;
  }

  const html = renderSafeEmail(campaign.html_body, contact, {
    unsubscribeUrl: await tokens.createUnsubscribeUrl(claim),
    postalAddress: await db.getVerifiedWorkspaceAddress(job.workspaceId),
  });
  const result = await emailProvider.send({
    from: campaign.from_email, to: contact.email,
    subject: personalize(campaign.subject, contact), html,
    text: campaign.text_body,
    idempotencyKey: `recipient:${claim.id}`,
  });
  await db.recordProviderAcceptance(claim.id, result.id);
}
```

**Do not use this pseudocode as-is:** `db`, `tokens`, `emailProvider`, locking and state transitions must be implemented. Confirm your provider's idempotency and retry guarantees. Workers must use rate limits, retries for transient errors, and a dead-letter queue. Webhook handlers must verify signed raw request bodies, deduplicate event IDs, and suppress future sends after complaints, hard bounces or unsubscribes.

## 7. Safety and deliverability requirements

- Double opt-in support and source/consent audit trail; never scrape and bulk-message arbitrary addresses.
- Mandatory working unsubscribe endpoint and consistent suppression checks.
- Physical business mailing address in marketing messages.
- Domain authentication: SPF, DKIM, DMARC, verification and sending warmup.
- Verified webhook signatures and replay protection.
- Per-workspace quotas, abuse detection, campaign approval policies, rate limiting.
- Privacy exports/deletions, retention policy, access controls and audit trail.
- Text-only email fallback, responsive email-client-safe HTML, preview/test sending.
- Track open rates with caution because client privacy protections distort counts.

## 8. Acceptance tests

1. User A in workspace A cannot read/write workspace B data, including guessed record IDs.
2. Unsubscribed or complained contact never enters queued send, even if campaign was scheduled earlier.
3. Duplicate send job does not create duplicate messages under retry conditions.
4. Invalid sender domain prevents campaign launch.
5. Schedule, cancel and timezone behaviors are deterministic and audited.
6. CSV import validates dedupe, malformed rows and permission confirmation.
7. Webhook accepts only authentic signed payloads; event replay is idempotent.
8. Automation wait, branch, pause, resume, and versioning work per enrolled contact.
9. Test sends cannot be redirected to arbitrary unverified targets.
10. No fake analytics are presented as actual data.

## 9. Prompt for an AI coding agent

Build **Bluewave**, a new premium blue-and-white multi-tenant email marketing SaaS inspired by Mailchimp's *category and workflow*, with original visual identity and no copied logos, assets, text or proprietary source code.

**UI design:** Navy #071C44 sidebar, royal blue #155DFC primary, azure #3B82F6 accents, #DBEAFE highlights, #F7FAFF background, white cards, elegant shadows, Inter typography, Lucide icons, responsive app layout, polished animations, accessible interactions and beautifully designed empty/loading/error states. Use Next.js App Router, TypeScript, Tailwind, shadcn/ui. Fully design every page, not just a landing page.

**Pages:** Auth, onboarding, dashboard, campaign index, email creation wizard, drag-and-drop email editor, email templates, contact list, add/edit contact, CSV import, contact profile, tags, segment builder, signup forms, automation list and React Flow visual automation editor, analytics overview and campaign report, sender domains, billing, settings and users/roles.

**Backend:** Supabase PostgreSQL, Supabase Auth, per-tenant RLS, Zod validation, verified sender domains, Resend/SES provider interface, queue workers with Redis/BullMQ, signed provider webhooks, event tracking, compliant unsubscribe endpoints, consent logs, CRM contacts, audit trail, subscription checks and secure API routes. Put credentials only in environment variables and server-side code. Provide schema migrations, seed data, type-safe service functions, a .env.example, and reproducible setup.

**Email features:** Campaign wizard (recipients, from, subject, design, review, test, schedule), editable email templates, compatible HTML and text renderings, merge tags, safe asset hosting and responsive previews. Add a demo AI copywriting endpoint with provider adapter; fail gracefully if no key is configured.

**Automation:** React Flow canvas with subscribe/tag/click triggers, wait nodes, send-email nodes, conditions, branching, per-contact enrollment, worker scheduling, lifecycle state and execution history. No fake active automations.

**Guardrails:** Only send marketing messages to contacts with verified consent, provide unsubscribe + physical postal address, respect suppression immediately, use verified sender domains, implement webhooks, deliverability safeguards, rate limiting, anti-abuse detection and RBAC. Do not invent real analytics in production.

**Deliverables:** Running source code, a usable dashboard, functional navigation/forms, fully implemented CRUD, SQL migrations and RLS tests, actual email provider integration, persistent job worker, tests, documentation and deployment steps. Separate demo/mock modes visibly from production behavior. Build in phases, completing and testing each feature end-to-end before moving on. Do not leave dead buttons, placeholder links or misleading success messages.

## 10. Implementation phases

1. **Foundation:** Auth, workspace, navigation, database and RLS.
2. **CRM:** Contacts, consent, tags, segments, import and unsubscribe.
3. **Editor:** Email templates, asset storage, preview and campaign drafting.
4. **Delivery:** Domain authentication, verified sender, workers, scheduling, test sends and webhooks.
5. **Automation:** Visual builder, trigger ingestion, execution engine, branches, delays, retries and audit.
6. **Business:** Reports, AI copy tools, billing, quotas, team roles, reliability hardening and deployment.

Reference docs: https://mailchimp.com/help/create-customer-journey/ ; https://mailchimp.com/help/getting-started-with-campaigns/ ; https://mailchimp.com/help/anti-spam-requirements-for-email/ ; https://resend.com/features/webhooks
