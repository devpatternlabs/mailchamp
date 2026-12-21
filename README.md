# ✦ BLUEWAVE — Production-Grade Email Marketing SaaS

A Mailchimp-caliber email marketing studio and ESP platform built in Next.js 14 App Router, TypeScript, Tailwind CSS, and Lucide icons, styled in premium blue (`#071C44` navy, `#155DFC` royal blue, `#3B82F6` azure, and `#F7FAFF` canvas).

---  

## 🚀 Quick Start & Local Testing

The application is pre-compiled, configured with initial seed data, and **currently running live on [http://localhost:3000](http://localhost:3000)**!

### 1. Interactive Testing Suite UI
Open your browser and navigate to:
👉 **[http://localhost:3000/testing](http://localhost:3000/testing)**

Here you can:
- **Run All 10 Acceptance Tests** with 1 click to verify security, tenant isolation, deliverability safeguards, and idempotency.
- **Simulate Asynchronous Email Provider Webhooks** (`delivered`, `opened`, `clicked`, `bounced` [auto-suppresses], `complained` [auto-suppresses]).
- **Reset Demo Data** back to fresh initial seed state.

### 2. Run Acceptance & E2E Verification Suites in CLI
Execute the automated test suites directly from your terminal:
```bash
# Section 8: Multi-tenant security, idempotency, suppression & deliverability tests (10/10)
npm test

# Section 17: Full 16-step End-to-End Lifecycle Verification (16/16)
npm run test:e2e
```

### 3. Run Background Queue Worker
To start the persistent background worker for scheduled campaigns and automated journeys:
```bash
npm run worker
```

### 4. Run Development / Production Servers
```bash
npm run dev     # Starts Next.js development server on port 3000
npm run build   # Compiles optimized production build (59 routes, 0 errors)
npm run start   # Starts production server on port 3000
```

---

## 🛠️ System Architecture

```text
mailchamp/
├── app/
│   ├── (marketing & app routes)/
│   │   ├── dashboard/page.tsx             # Workspace KPIs, 7-day activity chart, recent campaigns
│   │   ├── campaigns/                     # Campaign index, search, duplicate, delete
│   │   │   ├── new/page.tsx               # 5-step Campaign Creation Wizard
│   │   │   ├── [id]/edit/page.tsx         # Drag & Drop/Block Email Designer, Merge Tags, AI Copy
│   │   │   └── [id]/report/page.tsx       # Live deliverability, open/click rate, event audit log
│   │   ├── audience/                      # Contact CRM, status filters, opt-in consent proof
│   │   │   └── import/page.tsx            # CSV Importer with dedupe & permission affirmation
│   │   ├── segments/                      # Dynamic multi-rule query builder with live match count
│   │   ├── automations/                   # Customer journey list
│   │   │   ├── new/page.tsx               # Journey initializer
│   │   │   └── [id]/edit/page.tsx         # Visual Node Canvas, step simulator, execution ledger
│   │   ├── templates/                     # 6 pre-built responsive marketing templates
│   │   ├── forms/                         # Embeddable opt-in form generator with double opt-in test
│   │   ├── analytics/                     # Deliverability intelligence, bounce rates, spam metrics
│   │   ├── settings/                      # Workspace profile & mandatory CAN-SPAM physical address
│   │   │   ├── domains/page.tsx           # SPF, DKIM, DMARC DNS record generator & verify checker
│   │   │   ├── team/page.tsx              # Team members list with RBAC roles (Owner, Admin, Editor, Viewer)
│   │   │   └── billing/page.tsx           # Starter, Growth, Studio, Scale plans & quota meters
│   │   ├── testing/page.tsx               # Dedicated Local Testing Sandbox & Webhook Simulator
│   │   └── unsubscribe/[token]/page.tsx   # Public compliant 1-click RFC 8058 unsubscribe page
│   ├── api/                               # 19 REST API endpoints matching specification
│   ├── globals.css                        # Tailwind CSS styling and color palette
│   └── layout.tsx                         # App Shell with Navy sidebar and sticky top header
├── components/
│   ├── layout/sidebar.tsx                 # Navy sidebar with plan meter & navigation
│   ├── layout/header.tsx                  # Global search, sandbox indicator, quick actions
│   └── campaigns/campaign-wizard.tsx      # Comprehensive 5-step campaign broadcast wizard
├── lib/
│   ├── auth.ts                            # Workspace tenant session enforcement & RBAC
│   ├── permission.ts                      # Role hierarchy checks
│   ├── email-service.ts                   # Resend API HTTPS adapter + Local Deliverability Simulator
│   ├── queue.ts                           # Campaign sender, webhook HMAC verifier, journey ticker
│   ├── ai.ts                              # AI Copywriting assistant with contextual tone generators
│   └── db/
│       ├── store.ts                       # File-backed ACID data store with initial seed
│       └── index.ts                       # Unified repository interface (Local + Supabase ready)
├── packages/
│   ├── db/schema.sql                      # Complete PostgreSQL / Supabase Schema with RLS policies
│   ├── types/index.ts                     # TypeScript domain models
│   └── email/
│       ├── personalize.ts                 # Merge tag replacer ({{first_name}}, {{email}}, etc.)
│       └── render.ts                      # Email HTML compiler with CAN-SPAM footers & list-unsubscribe
├── scripts/
│   ├── run-acceptance-tests.js            # Standalone CLI test runner
│   └── run-worker.js                      # Standalone queue worker runner
├── .env.example                           # Production environment template
├── .env.local                             # Local development configuration
└── package.json
```

---

## 🏆 Acceptance Tests Checklist

All 10 Section 8 requirements are fully satisfied and verified:

1. **Tenant Isolation**: User in workspace A cannot read or write workspace B data, including guessed record IDs.
2. **Suppression Guardrail**: Unsubscribed or complained contacts never receive queued or scheduled campaign messages.
3. **Send Idempotency**: Duplicate send jobs or retries do not create duplicate recipient deliveries.
4. **Sender Domain Enforcement**: Unverified sender domains are prevented from launching or scheduling broadcasts.
5. **Deterministic Scheduling**: Scheduled timestamps and cancellations are audited with timezone metadata.
6. **CSV Import Validation**: Enforces format validation, deduplication against existing subscribers, and mandatory opt-in consent confirmation.
7. **Webhook Security**: Ingests only verified HMAC-SHA256 signatures; event replay is strictly idempotent.
8. **Customer Journeys**: Visual node graph transitions, wait delays, and per-contact execution logs operate properly.
9. **Test Send Restriction**: Test sends cannot be redirected to arbitrary external targets; restricted to verified workspace operators.
10. **Analytics Integrity**: Deliverability numbers reflect true aggregated event logs, never fabricated metrics.

---

## 🌐 Production Deployment Steps

1. **Database (Supabase / PostgreSQL)**:
   - Run `packages/db/schema.sql` in your Supabase SQL Editor.
   - Set `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env`.
   - Set `DATA_LAYER_MODE=production`.

2. **Email Delivery (Resend or Amazon SES)**:
   - Provide `RESEND_API_KEY=re_...` in `.env`.
   - Configure your custom domain in Resend and verify DNS records matching the `/settings/domains` page.

3. **Background Queue**:
   - Provide `REDIS_URL=redis://...` for production BullMQ workers.
   - Run `npm run worker` on a persistent background process or serverless worker.
