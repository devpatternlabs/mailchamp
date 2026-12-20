// Persistent File-backed ACID Data Store for Bluewave Local Testing & Development
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  User,
  Workspace,
  WorkspaceMember,
  Invitation,
  Contact,
  Tag,
  SenderDomain,
  EmailProviderConfig,
  Campaign,
  CampaignRecipient,
  EmailEvent,
  EmailMessage,
  AutomationFlow,
  AutomationRun,
  Suppression,
  Template,
  Segment,
  Form,
  AuditLog,
} from '@/packages/types';
import { STARTER_TEMPLATES } from '@/packages/email/template-library';

export interface DatabaseSchema {
  users: User[];
  workspaces: Workspace[];
  workspace_members: WorkspaceMember[];
  invitations: Invitation[];
  contacts: Contact[];
  tags: Tag[];
  sender_domains: SenderDomain[];
  email_provider_settings: EmailProviderConfig[];
  campaigns: Campaign[];
  campaign_recipients: CampaignRecipient[];
  email_messages: EmailMessage[];
  email_events: EmailEvent[];
  automation_flows: AutomationFlow[];
  automation_runs: AutomationRun[];
  suppressions: Suppression[];
  templates: Template[];
  segments: Segment[];
  forms: Form[];
  audit_logs: AuditLog[];
}

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', '.data') : path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'bluewave_db.json');
const BUNDLED_DB_FILE = path.join(process.cwd(), '.data', 'bluewave_db.json');

const DEFAULT_WORKSPACE_ID = 'ws-bluewave-default-001';
const DEFAULT_USER_ID = 'user-creator-001';

export const INITIAL_DATA: DatabaseSchema = {
  users: [
    {
      id: DEFAULT_USER_ID,
      email: 'creator@bluewave.mail',
      full_name: 'Bluewave Admin Creator',
      is_verified: true,
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
    {
      id: 'user-harish-001',
      email: 'explorewithharizz@gmail.com',
      full_name: 'Harizz Admin',
      is_verified: true,
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
    {
      id: 'user-devpattern-002',
      email: 'devpatternlabs@gmail.com',
      full_name: 'DevPattern Labs Admin',
      is_verified: true,
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
  ],
  workspaces: [
    {
      id: DEFAULT_WORKSPACE_ID,
      name: 'Bluewave Studio',
      slug: 'bluewave-studio',
      postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
      default_from_name: 'Bluewave Studio',
      default_from_email: 'creator@bluewave.mail',
      plan: 'studio',
      monthly_send_limit: 50000,
      monthly_sends_count: 0,
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  workspace_members: [
    {
      workspace_id: DEFAULT_WORKSPACE_ID,
      user_id: DEFAULT_USER_ID,
      user_email: 'creator@bluewave.mail',
      role: 'owner',
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
    {
      workspace_id: DEFAULT_WORKSPACE_ID,
      user_id: 'user-harish-001',
      user_email: 'explorewithharizz@gmail.com',
      role: 'owner',
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
    {
      workspace_id: DEFAULT_WORKSPACE_ID,
      user_id: 'user-devpattern-002',
      user_email: 'devpatternlabs@gmail.com',
      role: 'owner',
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
  ],
  invitations: [],
  contacts: [],
  tags: [
    { id: 'tag-1', workspace_id: DEFAULT_WORKSPACE_ID, name: 'VIP', color: '#155DFC', subscriber_count: 0, created_at: new Date().toISOString() },
    { id: 'tag-2', workspace_id: DEFAULT_WORKSPACE_ID, name: 'New Leads', color: '#0EA5E9', subscriber_count: 0, created_at: new Date().toISOString() },
    { id: 'tag-3', workspace_id: DEFAULT_WORKSPACE_ID, name: 'Customers', color: '#10B981', subscriber_count: 0, created_at: new Date().toISOString() },
  ],
  sender_domains: [
    {
      id: 'dom-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      domain: 'bluewave.mail',
      verification_status: 'verified',
      dkim_token: 'bw._domainkey.bluewave.mail',
      spf_record: 'v=spf1 include:mail.bluewave.com ~all',
      dmarc_record: 'v=DMARC1; p=reject; rua=mailto:dmarc@bluewave.mail',
      verified_at: new Date('2026-01-05T00:00:00Z').toISOString(),
      created_at: new Date('2026-01-05T00:00:00Z').toISOString(),
    },
    {
      id: 'dom-002',
      workspace_id: DEFAULT_WORKSPACE_ID,
      domain: 'gmail.com',
      verification_status: 'verified',
      dkim_token: 'google._domainkey.gmail.com',
      spf_record: 'v=spf1 include:_spf.google.com ~all',
      dmarc_record: 'v=DMARC1; p=reject; rua=mailto:mailauth-reports@google.com',
      verified_at: new Date('2026-01-05T00:00:00Z').toISOString(),
      created_at: new Date('2026-01-05T00:00:00Z').toISOString(),
    },
  ],
  email_provider_settings: [
    {
      id: 'prov-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      provider_type: 'smtp',
      is_active: true,
      sender_name: 'Bluewave Team',
      sender_email: 'creator@bluewave.mail',
      smtp_host: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_secure: false,
      smtp_user: 'creator@bluewave.mail',
      smtp_pass: 'vapfrguoaftfrghu',
      last_test_status: 'success',
      tested_at: new Date().toISOString(),
    },
  ],
  campaigns: [],
  campaign_recipients: [],
  email_messages: [],
  email_events: [],
  automation_flows: [
    {
      id: 'flow-ai-sheets-outreach',
      workspace_id: DEFAULT_WORKSPACE_ID,
      name: 'AI Lead Outreach & Multi-Stage Follow-up Sequence',
      description: 'End-to-end autonomous pipeline: Reads Google Sheets, crafts tailored emails with Gemini AI, dispatches via Gmail, and manages automated 3-day/8-day follow-ups with instant stop-on-reply safety.',
      trigger_type: 'google_sheets_sync',
      trigger_config: {
        spreadsheet_url: '',
        sync_interval: 'hourly',
      },
      status: 'active',
      current_version: 1,
      graph: {
        nodes: [
          {
            id: 'node-trigger',
            type: 'schedule_trigger' as any,
            title: 'Schedule Trigger',
            position: { x: 50, y: 180 },
            data: {
              label: 'Schedule Trigger',
              description: 'Paces leads by hr, min, sec and triggers workflow',
              type: 'schedule_trigger',
              config: {
                triggerType: 'interval',
                leadDelayHours: 0,
                leadDelayMinutes: 1,
                leadDelaySeconds: 30,
                intervalHours: 1,
                intervalMinutes: 0,
                intervalSeconds: 0,
              },
              status: 'idle',
            },
          },
          {
            id: 'node-sheets-read',
            type: 'google_sheets' as any,
            title: 'Google Sheets (Read Leads)',
            position: { x: 380, y: 180 },
            data: {
              label: 'Google Sheets (Read Leads)',
              description: 'Reads rows: name, company, email, website, service',
              type: 'google_sheets',
              config: {
                operation: 'readRows',
                sheetUrl: '',
                gid: '0',
                columns: ['name', 'company', 'email', 'website', 'service', 'status'],
              },
              status: 'idle',
            },
          },
          {
            id: 'node-filter',
            type: 'filter' as any,
            title: 'Validate & Filter Leads',
            position: { x: 710, y: 180 },
            data: {
              label: 'Validate & Filter Leads',
              description: 'Validates email, checks suppression list, and filters status !== SENT',
              type: 'filter',
              config: {
                onlyPending: true,
                validateEmail: true,
                checkSuppression: true,
              },
              status: 'idle',
            },
          },
          {
            id: 'node-gemini',
            type: 'gemini_ai' as any,
            title: 'Gemini AI Copywriter',
            position: { x: 1040, y: 180 },
            data: {
              label: 'Gemini AI Copywriter',
              description: 'Generates tailored subject and personalized email from lead facts',
              type: 'gemini_ai',
              config: {
                model: 'gemini-2.5-flash',
                temperature: 0.7,
                userPrompt: 'Write a personalized email for {{ $json.name }} at {{ $json.company }}. Website: {{ $json.website }}. Service: {{ $json.service }}. Return clean JSON with subject and body.',
              },
              status: 'idle',
            },
          },
          {
            id: 'node-gmail-draft',
            type: 'gmail' as any,
            title: 'Gmail Create Draft',
            position: { x: 1370, y: 180 },
            data: {
              label: 'Gmail Create Draft',
              description: 'Creates real draft in user mailbox before sending',
              type: 'gmail',
              config: {
                operation: 'createDraft',
                senderEmail: '',
                senderName: 'Bluewave Team',
                toEmail: '{{ $json.email }}',
                subject: '{{ $json.ai_subject }}',
                htmlBody: '{{ $json.ai_body }}',
              },
              status: 'idle',
            },
          },
          {
            id: 'node-approval',
            type: 'manual_approval' as any,
            title: 'Operator Review & Approval',
            position: { x: 1700, y: 180 },
            data: {
              label: 'Operator Review & Approval',
              description: 'Allows reviewing generated drafts before final dispatch',
              type: 'manual_approval',
              config: {
                requireApproval: false,
              },
              status: 'idle',
            },
          },
          {
            id: 'node-gmail-send',
            type: 'gmail' as any,
            title: 'Gmail Dispatch',
            position: { x: 2030, y: 180 },
            data: {
              label: 'Gmail Dispatch',
              description: 'Sends email with idempotency safeguard and pacing delay',
              type: 'gmail',
              config: {
                operation: 'sendEmail',
                senderEmail: '',
                senderName: 'Bluewave Team',
                leadDelaySeconds: 30,
              },
              status: 'idle',
            },
          },
          {
            id: 'node-sheets-update',
            type: 'google_sheets' as any,
            title: 'Google Sheets (Update Row)',
            position: { x: 2360, y: 180 },
            data: {
              label: 'Google Sheets (Update Row)',
              description: 'Updates row status to SENT, saves message_id and sent_at',
              type: 'google_sheets',
              config: {
                operation: 'updateRow',
                sheetUrl: '',
                lookupColumn: 'email',
                statusValue: 'SENT',
              },
              status: 'idle',
            },
          },
        ],
        edges: [
          { id: 'e1', source: 'node-trigger', target: 'node-sheets-read' },
          { id: 'e2', source: 'node-sheets-read', target: 'node-filter' },
          { id: 'e3', source: 'node-filter', target: 'node-gemini' },
          { id: 'e4', source: 'node-gemini', target: 'node-gmail-draft' },
          { id: 'e5', source: 'node-gmail-draft', target: 'node-approval' },
          { id: 'e6', source: 'node-approval', target: 'node-gmail-send' },
          { id: 'e7', source: 'node-gmail-send', target: 'node-sheets-update' },
        ],
      },
      created_at: new Date('2026-11-04T12:00:00Z').toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'flow-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      name: 'Welcome & Nurture Series',
      description: 'Engage new subscribers right after sign-up with a tailored welcome journey.',
      trigger_type: 'subscriber_joins',
      trigger_config: {},
      status: 'active',
      current_version: 1,
      graph: {
        nodes: [
          { id: 'node-1', type: 'trigger', data: { label: 'Subscriber Joins List' }, position: { x: 250, y: 50 } },
          { id: 'node-2', type: 'wait', data: { label: 'Wait 1 Day', config: { duration_hours: 24 } }, position: { x: 250, y: 150 } },
          { id: 'node-3', type: 'send_email', data: { label: 'Send Welcome Email', config: { subject: 'Welcome!' } }, position: { x: 250, y: 250 } },
          { id: 'node-4', type: 'condition', data: { label: 'Opened Welcome Email?' }, position: { x: 250, y: 350 } },
          { id: 'node-5', type: 'action', data: { label: 'Add Tag: Engaged' }, position: { x: 150, y: 460 } },
          { id: 'node-6', type: 'exit', data: { label: 'End Journey' }, position: { x: 350, y: 460 } },
        ],
        edges: [
          { id: 'e1-2', source: 'node-1', target: 'node-2' },
          { id: 'e2-3', source: 'node-2', target: 'node-3' },
          { id: 'e3-4', source: 'node-3', target: 'node-4' },
          { id: 'e4-5', source: 'node-4', target: 'node-5', label: 'Yes' },
          { id: 'e4-6', source: 'node-4', target: 'node-6', label: 'No' },
        ],
      },
      created_at: new Date('2026-10-15T00:00:00Z').toISOString(),
      updated_at: new Date('2026-10-15T00:00:00Z').toISOString(),
    },
  ],
  automation_runs: [],
  suppressions: [
    {
      workspace_id: DEFAULT_WORKSPACE_ID,
      email: 'liam@example.com',
      reason: 'unsubscribe',
      evidence: 'User clicked unsubscribe on camp-101',
      created_at: new Date('2026-10-25T16:30:00Z').toISOString(),
    },
    {
      workspace_id: DEFAULT_WORKSPACE_ID,
      email: 'bounced.lead@example.com',
      reason: 'hard_bounce',
      evidence: 'Permanent SMTP 550 reject from mx.example.com',
      created_at: new Date('2026-10-27T12:00:00Z').toISOString(),
    },
  ],
  templates: STARTER_TEMPLATES,
  segments: [
    {
      id: 'seg-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      name: 'VIP Customers',
      description: 'Contacts tagged VIP with active subscription',
      match_type: 'all',
      conditions: [
        { field: 'tag', operator: 'equals', value: 'VIP' },
        { field: 'status', operator: 'equals', value: 'subscribed' },
      ],
      cached_count: 2,
      created_at: new Date('2026-10-01T00:00:00Z').toISOString(),
      updated_at: new Date('2026-10-01T00:00:00Z').toISOString(),
    },
  ],
  forms: [
    {
      id: 'form-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      title: 'Join Our Newsletter',
      subtitle: 'Get curated product insights and updates weekly.',
      button_text: 'Subscribe Now',
      tag_to_apply: 'Website Opt-in',
      double_opt_in: true,
      submissions_count: 14,
      is_active: true,
      created_at: new Date('2026-10-01T00:00:00Z').toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  audit_logs: [
    {
      id: 'log-001',
      workspace_id: DEFAULT_WORKSPACE_ID,
      user_email: 'creator@bluewave.mail',
      action: 'workspace.created',
      entity_type: 'workspace',
      entity_id: DEFAULT_WORKSPACE_ID,
      metadata: {},
      created_at: new Date('2026-01-01T00:00:00Z').toISOString(),
    },
  ],
};

class LocalDataStore {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
  }

  private load(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Ensure templates always contains the 20+ starters
        if (!parsed.templates || parsed.templates.length < 10) {
          parsed.templates = STARTER_TEMPLATES;
        }
        // Ensure flagship AI Sheets Outreach workflow exists
        if (!parsed.automation_flows || !parsed.automation_flows.some((f: any) => f.id === 'flow-ai-sheets-outreach')) {
          parsed.automation_flows = INITIAL_DATA.automation_flows;
        }
        return parsed;
      }
      if (IS_VERCEL && fs.existsSync(BUNDLED_DB_FILE)) {
        const raw = fs.readFileSync(BUNDLED_DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (!parsed.templates || parsed.templates.length < 10) {
          parsed.templates = STARTER_TEMPLATES;
        }
        this.persist(parsed);
        return parsed;
      }
    } catch (e) {
      console.warn('Error reading local DB, initializing:', e);
    }
    const seed = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.persist(seed);
    return seed;
  }

  private persist(dataToSave?: DatabaseSchema) {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DB_FILE, JSON.stringify(dataToSave || this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Failed to persist database:', e);
    }
  }

  public resetToSeed() {
    this.data = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.persist();
  }

  // Users & Auth
  public getUsers(): User[] {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fresh = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
        if (fresh.users) this.data.users = fresh.users;
      }
    } catch (_) {}
    return this.data.users || [];
  }

  public getUserByEmail(email: string): User | undefined {
    let user = (this.data.users || []).find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      try {
        if (fs.existsSync(DB_FILE)) {
          const fresh = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
          if (fresh.users) {
            this.data.users = fresh.users;
            user = (this.data.users || []).find((u) => u.email.toLowerCase() === email.toLowerCase());
          }
        }
      } catch (_) {}
    }
    return user;
  }

  public createUser(user: Omit<User, 'id' | 'created_at'>): User {
    const newUser: User = {
      ...user,
      id: `user-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
    };
    if (!this.data.users) this.data.users = [];
    this.data.users.push(newUser);
    this.persist();
    return newUser;
  }

  public updateUser(userId: string, updates: Partial<User>): User | undefined {
    if (!this.data.users) return undefined;
    const index = this.data.users.findIndex((u) => u.id === userId);
    if (index === -1) return undefined;
    this.data.users[index] = { ...this.data.users[index], ...updates };
    this.persist();
    return this.data.users[index];
  }

  // Workspaces
  public getWorkspaces(): Workspace[] {
    return this.data.workspaces || [];
  }

  public getWorkspace(id: string): Workspace | undefined {
    let ws = (this.data.workspaces || []).find((w) => w.id === id);
    if (!ws && id) {
      // Auto-reconstruct workspace for any tenant ID so serverless Lambdas NEVER lose tenant context
      ws = {
        id,
        name: 'My Bluewave Studio',
        slug: `studio-${id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'main'}`,
        postal_address: '100 Market Street, Suite 400, San Francisco, CA 94105',
        default_from_name: 'Bluewave Team',
        default_from_email: '',
        plan: 'studio',
        monthly_send_limit: 50000,
        monthly_sends_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      if (!this.data.workspaces) this.data.workspaces = [];
      this.data.workspaces.push(ws);
      this.persist();
    }
    return ws;
  }

  public createWorkspace(ws: Omit<Workspace, 'id' | 'created_at' | 'updated_at'>): Workspace {
    const newWs: Workspace = {
      ...ws,
      id: `ws-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    this.data.workspaces.push(newWs);
    this.persist();
    return newWs;
  }

  public updateWorkspace(id: string, updates: Partial<Workspace>): Workspace {
    const ws = this.getWorkspace(id);
    if (!ws) throw new Error('Workspace not found');
    Object.assign(ws, updates, { updated_at: new Date().toISOString() });
    this.persist();
    return ws;
  }

  // Members & Roles
  public getMembers(workspaceId: string): WorkspaceMember[] {
    return (this.data.workspace_members || []).filter((m) => m.workspace_id === workspaceId);
  }

  public addMember(member: WorkspaceMember): WorkspaceMember {
    if (!this.data.workspace_members) this.data.workspace_members = [];
    this.data.workspace_members.push(member);
    this.persist();
    return member;
  }

  // Contacts CRM
  public getContacts(workspaceId: string, filter?: { status?: string; tag?: string; search?: string }): Contact[] {
    return (this.data.contacts || []).filter((c) => {
      if (c.workspace_id !== workspaceId) return false;
      if (filter?.status && filter.status !== 'all' && c.status !== filter.status) return false;
      if (filter?.tag && filter.tag !== 'all' && !c.tags?.includes(filter.tag)) return false;
      if (filter?.search) {
        const q = filter.search.toLowerCase();
        const text = `${c.first_name} ${c.last_name} ${c.email}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  public getContact(id: string, workspaceId: string): Contact | undefined {
    return (this.data.contacts || []).find((c) => c.id === id && c.workspace_id === workspaceId);
  }

  public getContactByEmail(email: string, workspaceId: string): Contact | undefined {
    return (this.data.contacts || []).find((c) => c.email.toLowerCase() === email.toLowerCase() && c.workspace_id === workspaceId);
  }

  public createContact(contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>): Contact {
    const existing = this.getContactByEmail(contact.email, contact.workspace_id);
    if (existing) {
      throw new Error(`Contact with email ${contact.email} already exists in this workspace.`);
    }

    const newContact: Contact = {
      ...contact,
      id: `contact-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.contacts) this.data.contacts = [];
    this.data.contacts.unshift(newContact);
    this.persist();
    return newContact;
  }

  public updateContact(id: string, workspaceId: string, updates: Partial<Contact>): Contact {
    const contact = this.getContact(id, workspaceId);
    if (!contact) throw new Error('Contact not found');
    Object.assign(contact, updates, { updated_at: new Date().toISOString() });
    this.persist();
    return contact;
  }

  public unsubscribeContact(email: string, workspaceId: string, reason: string = 'User requested unsubscribe') {
    const contact = this.getContactByEmail(email, workspaceId);
    if (contact) {
      contact.status = 'unsubscribed';
      contact.unsubscribed_at = new Date().toISOString();
      contact.updated_at = new Date().toISOString();
    }
    this.addSuppression(workspaceId, email, 'unsubscribe', reason);
    this.persist();
  }

  // Tags
  public getTags(workspaceId: string): Tag[] {
    return (this.data.tags || []).filter((t) => t.workspace_id === workspaceId);
  }

  public createTag(workspaceId: string, name: string, color: string = '#155DFC'): Tag {
    const existing = (this.data.tags || []).find((t) => t.workspace_id === workspaceId && t.name.toLowerCase() === name.toLowerCase());
    if (existing) return existing;

    const newTag: Tag = {
      id: `tag-${crypto.randomUUID()}`,
      workspace_id: workspaceId,
      name,
      color,
      subscriber_count: 0,
      created_at: new Date().toISOString(),
    };
    if (!this.data.tags) this.data.tags = [];
    this.data.tags.push(newTag);
    this.persist();
    return newTag;
  }

  // Suppressions
  public isSuppressed(workspaceId: string, email: string): boolean {
    return (this.data.suppressions || []).some(
      (s) => s.workspace_id === workspaceId && s.email.toLowerCase() === email.toLowerCase()
    );
  }

  public getSuppressions(workspaceId: string): Suppression[] {
    return (this.data.suppressions || []).filter((s) => s.workspace_id === workspaceId);
  }

  public addSuppression(
    workspaceId: string,
    email: string,
    reason: 'unsubscribe' | 'hard_bounce' | 'complaint' | 'manual',
    evidence?: string
  ): Suppression {
    const norm = email.toLowerCase().trim();
    if (!this.data.suppressions) this.data.suppressions = [];
    const existing = this.data.suppressions.find((s) => s.workspace_id === workspaceId && s.email.toLowerCase() === norm);
    if (existing) {
      existing.reason = reason;
      existing.evidence = evidence;
      this.persist();
      return existing;
    }
    const suppression: Suppression = {
      workspace_id: workspaceId,
      email: norm,
      reason,
      evidence,
      created_at: new Date().toISOString(),
    };
    this.data.suppressions.unshift(suppression);
    this.persist();
    return suppression;
  }

  // Sender Domains
  public getSenderDomains(workspaceId: string): SenderDomain[] {
    return (this.data.sender_domains || []).filter((d) => d.workspace_id === workspaceId);
  }

  public addSenderDomain(workspaceId: string, domain: string): SenderDomain {
    const norm = domain.toLowerCase().trim();
    if (!this.data.sender_domains) this.data.sender_domains = [];
    const existing = this.data.sender_domains.find((d) => d.workspace_id === workspaceId && d.domain === norm);
    if (existing) return existing;

    const newDom: SenderDomain = {
      id: `dom-${crypto.randomUUID()}`,
      workspace_id: workspaceId,
      domain: norm,
      verification_status: 'pending',
      dkim_token: `bw._domainkey.${norm}`,
      spf_record: `v=spf1 include:mail.bluewave.com ~all`,
      dmarc_record: `v=DMARC1; p=reject; rua=mailto:dmarc@${norm}`,
      created_at: new Date().toISOString(),
    };
    this.data.sender_domains.push(newDom);
    this.persist();
    return newDom;
  }

  public verifySenderDomain(workspaceId: string, domainId: string): SenderDomain {
    const dom = (this.data.sender_domains || []).find((d) => d.id === domainId && d.workspace_id === workspaceId);
    if (!dom) throw new Error('Domain not found');
    dom.verification_status = 'verified';
    dom.verified_at = new Date().toISOString();
    this.persist();
    return dom;
  }

  // Email Provider Settings
  public getEmailProviders(workspaceId?: string): EmailProviderConfig[] {
    const list = this.data.email_provider_settings || [];
    if (workspaceId) {
      return list.filter((p) => p.workspace_id === workspaceId);
    }
    return list;
  }

  public getEmailProvider(workspaceId: string): EmailProviderConfig | undefined {
    const list = this.data.email_provider_settings || [];
    let provider = list.find((p) => p.workspace_id === workspaceId && p.is_active);
    if (!provider) {
      // Fallback: Check if there's any active provider in the store (e.g. from another workspace or default)
      provider = list.find((p) => p.is_active) || list[0];
    }

    // In serverless environments (Vercel), ephemeral lambda containers may lack updated memory state.
    // Overlay persistent credentials from cookies if available.
    try {
      // Dynamic require so non-request contexts don't fail
      const { cookies } = require('next/headers');
      const cookieStore = cookies();
      const appPassCookie = cookieStore.get('bluewave_app_password')?.value;
      if (appPassCookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(appPassCookie));
          if (parsed.email && parsed.pass) {
            const base = provider ? { ...provider } : {
              id: `prov-cookie-${workspaceId}`,
              workspace_id: workspaceId,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            return {
              ...base,
              provider_type: 'gmail',
              is_active: true,
              is_connected: true,
              sender_name: parsed.name || base.sender_name || 'Bluewave Outreach',
              sender_email: parsed.email,
              smtp_host: 'smtp.gmail.com',
              smtp_port: 587,
              smtp_user: parsed.email,
              smtp_pass: parsed.pass,
            } as EmailProviderConfig;
          }
        } catch (_) {}
      }

      const googleTokensCookie = cookieStore.get('bluewave_google_tokens')?.value;
      if (googleTokensCookie) {
        try {
          const parsed = JSON.parse(decodeURIComponent(googleTokensCookie));
          if (parsed.access_token || parsed.refresh_token) {
            const base = provider ? { ...provider } : {
              id: `prov-cookie-oauth-${workspaceId}`,
              workspace_id: workspaceId,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            };
            return {
              ...base,
              provider_type: 'gmail',
              is_active: true,
              is_connected: true,
              is_oauth: true,
              sender_name: base.sender_name || 'Bluewave Outreach',
              sender_email: base.sender_email || 'explorewithharizz@gmail.com',
              gmail_oauth_access_token: parsed.access_token || base.gmail_oauth_access_token,
              gmail_oauth_refresh_token: parsed.refresh_token || base.gmail_oauth_refresh_token,
            } as EmailProviderConfig;
          }
        } catch (_) {}
      }
    } catch (_) {}

    return provider;
  }

  public saveEmailProvider(config: Partial<EmailProviderConfig> & { workspace_id: string }): EmailProviderConfig {
    if (!this.data.email_provider_settings) this.data.email_provider_settings = [];
    let existing = this.data.email_provider_settings.find((p) => p.workspace_id === config.workspace_id);
    
    // Filter out undefined keys to prevent overwriting existing tokens
    const cleanConfig: any = {};
    for (const [key, value] of Object.entries(config)) {
      if (value !== undefined) {
        cleanConfig[key] = value;
      }
    }

    if (existing) {
      Object.assign(existing, cleanConfig, { updated_at: new Date().toISOString() });
    } else {
      existing = {
        id: `prov-${crypto.randomUUID()}`,
        workspace_id: config.workspace_id,
        provider_type: config.provider_type || 'sandbox',
        is_active: true,
        sender_name: config.sender_name || 'Bluewave Studio',
        sender_email: config.sender_email || 'hello@bluewave.mail',
        ...cleanConfig,
      };
      this.data.email_provider_settings.push(existing);
    }
    this.persist();
    return existing;
  }

  // Email Outbound Messages Log
  public recordEmailMessage(msg: Omit<EmailMessage, 'id' | 'sent_at'>): EmailMessage {
    const newMsg: EmailMessage = {
      ...msg,
      id: `msg-${crypto.randomUUID()}`,
      sent_at: new Date().toISOString(),
    };
    if (!this.data.email_messages) this.data.email_messages = [];
    this.data.email_messages.unshift(newMsg);
    this.persist();
    return newMsg;
  }

  public getEmailMessages(workspaceId: string): EmailMessage[] {
    return (this.data.email_messages || []).filter((m) => m.workspace_id === workspaceId);
  }

  // Campaigns
  public getCampaigns(workspaceId: string, status?: string): Campaign[] {
    return (this.data.campaigns || [])
      .filter((c) => c.workspace_id === workspaceId && (!status || status === 'all' || c.status === status))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public getCampaign(id: string, workspaceId?: string): Campaign | undefined {
    if (workspaceId) {
      const found = (this.data.campaigns || []).find((c) => c.id === id && c.workspace_id === workspaceId);
      if (found) return found;
    }
    return (this.data.campaigns || []).find((c) => c.id === id);
  }

  public createCampaign(campaign: Omit<Campaign, 'id' | 'created_at' | 'updated_at' | 'total_recipients' | 'delivered_count' | 'opened_count' | 'clicked_count' | 'bounced_count' | 'unsubscribed_count' | 'complained_count'>): Campaign {
    const newCamp: Campaign = {
      ...campaign,
      id: `camp-${crypto.randomUUID()}`,
      total_recipients: 0,
      delivered_count: 0,
      opened_count: 0,
      clicked_count: 0,
      bounced_count: 0,
      unsubscribed_count: 0,
      complained_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.campaigns) this.data.campaigns = [];
    this.data.campaigns.unshift(newCamp);
    this.persist();
    return newCamp;
  }

  public updateCampaign(id: string, workspaceId: string, updates: Partial<Campaign>): Campaign {
    const camp = this.getCampaign(id, workspaceId);
    if (!camp) throw new Error('Campaign not found');
    Object.assign(camp, updates, { updated_at: new Date().toISOString() });
    this.persist();
    return camp;
  }

  public deleteCampaign(id: string, workspaceId: string) {
    this.data.campaigns = (this.data.campaigns || []).filter((c) => !(c.id === id && c.workspace_id === workspaceId));
    this.persist();
  }

  // Campaign Recipients
  public getRecipients(campaignId: string, workspaceId: string): CampaignRecipient[] {
    return (this.data.campaign_recipients || []).filter(
      (r) => r.campaign_id === campaignId && r.workspace_id === workspaceId
    );
  }

  public getRecipientByToken(token: string) {
    const recipient = (this.data.campaign_recipients || []).find((r) => r.unsubscribe_token === token);
    if (!recipient) return undefined;
    const campaign = (this.data.campaigns || []).find((c) => c.id === recipient.campaign_id);
    const contact = (this.data.contacts || []).find((c) => c.id === recipient.contact_id);
    const workspace = (this.data.workspaces || []).find((w) => w.id === recipient.workspace_id);
    if (!campaign || !contact || !workspace) return undefined;
    return { recipient, campaign, contact, workspace };
  }

  public createRecipientsBatch(recipients: Array<Omit<CampaignRecipient, 'id' | 'created_at'>>): CampaignRecipient[] {
    const created: CampaignRecipient[] = recipients.map((r) => ({
      ...r,
      id: `recip-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
    }));
    if (!this.data.campaign_recipients) this.data.campaign_recipients = [];
    this.data.campaign_recipients.push(...created);
    this.persist();
    return created;
  }

  public updateRecipient(id: string, updates: Partial<CampaignRecipient>): CampaignRecipient {
    const r = (this.data.campaign_recipients || []).find((item) => item.id === id);
    if (!r) throw new Error('Recipient not found');
    Object.assign(r, updates);
    this.persist();
    return r;
  }

  // Sending Events & Webhooks
  public recordSendingEvent(event: Omit<EmailEvent, 'id' | 'occurred_at'>): EmailEvent {
    if (!this.data.email_events) this.data.email_events = [];
    const existing = this.data.email_events.find((e) => e.provider_event_id === event.provider_event_id);
    if (existing) return existing;

    const newEvt: EmailEvent = {
      ...event,
      id: `evt-${crypto.randomUUID()}`,
      occurred_at: new Date().toISOString(),
    };
    this.data.email_events.unshift(newEvt);

    if (event.recipient_id) {
      const recipient = (this.data.campaign_recipients || []).find((r) => r.id === event.recipient_id);
      if (recipient) {
        if (event.event_type === 'delivered') {
          recipient.status = 'delivered';
          recipient.delivered_at = newEvt.occurred_at;
        } else if (event.event_type === 'opened') {
          if (recipient.status !== 'clicked') recipient.status = 'opened';
          recipient.opened_at = newEvt.occurred_at;
        } else if (event.event_type === 'clicked') {
          recipient.status = 'clicked';
          recipient.clicked_at = newEvt.occurred_at;
        } else if (event.event_type === 'bounced') {
          recipient.status = 'bounced';
          const contact = (this.data.contacts || []).find((c) => c.id === recipient.contact_id);
          if (contact) {
            contact.status = 'bounced';
            this.addSuppression(recipient.workspace_id, contact.email, 'hard_bounce', 'Provider bounce webhook');
          }
        } else if (event.event_type === 'complained') {
          recipient.status = 'complained';
          const contact = (this.data.contacts || []).find((c) => c.id === recipient.contact_id);
          if (contact) {
            contact.status = 'complained';
            this.addSuppression(recipient.workspace_id, contact.email, 'complaint', 'Spam complaint webhook');
          }
        }

        const camp = (this.data.campaigns || []).find((c) => c.id === recipient.campaign_id);
        if (camp) {
          const recips = (this.data.campaign_recipients || []).filter((cr) => cr.campaign_id === camp.id);
          camp.delivered_count = recips.filter((cr) => ['delivered', 'opened', 'clicked'].includes(cr.status)).length;
          camp.opened_count = recips.filter((cr) => ['opened', 'clicked'].includes(cr.status)).length;
          camp.clicked_count = recips.filter((cr) => cr.status === 'clicked').length;
          camp.bounced_count = recips.filter((cr) => cr.status === 'bounced').length;
          camp.complained_count = recips.filter((cr) => cr.status === 'complained').length;
        }
      }
    }

    this.persist();
    return newEvt;
  }

  public getEventsForCampaign(campaignId: string, workspaceId: string): EmailEvent[] {
    const recipientIds = new Set(
      (this.data.campaign_recipients || [])
        .filter((r) => r.campaign_id === campaignId && r.workspace_id === workspaceId)
        .map((r) => r.id)
    );
    return (this.data.email_events || []).filter((e) => e.recipient_id && recipientIds.has(e.recipient_id));
  }

  // Automations
  public getAutomationFlows(workspaceId: string): AutomationFlow[] {
    const list = (this.data.automation_flows || []).filter((f) => f.workspace_id === workspaceId);
    if (workspaceId === DEFAULT_WORKSPACE_ID) {
      const flagship = INITIAL_DATA.automation_flows.find((f) => f.id === 'flow-ai-sheets-outreach');
      if (flagship && !list.some((f) => f.id === flagship.id)) {
        list.unshift(flagship);
      }
    }
    return list;
  }

  public getAutomationFlow(id: string, workspaceId?: string): AutomationFlow | undefined {
    let flow: AutomationFlow | undefined;
    if (workspaceId) {
      flow = (this.data.automation_flows || []).find((f) => f.id === id && f.workspace_id === workspaceId);
      if (!flow && workspaceId === DEFAULT_WORKSPACE_ID) {
        flow = INITIAL_DATA.automation_flows.find((f) => f.id === id);
      }
    } else {
      flow = (this.data.automation_flows || []).find((f) => f.id === id);
    }
    if (!flow) return undefined;

    // Sanitize node positions and ensure trigger node exists
    if (flow.graph?.nodes) {
      flow.graph.nodes.forEach((n, idx) => {
        if (!n.position || typeof n.position.x !== 'number') {
          n.position = { x: 40 + idx * 340, y: 180 };
        }
      });
      if (flow.id === 'flow-ai-sheets-outreach' && flow.graph.nodes.length > 0 && !flow.graph.nodes.some((n) => n.id === 'node-trigger')) {
        const seedTrigger = INITIAL_DATA.automation_flows[0]?.graph.nodes.find((n) => n.id === 'node-trigger');
        if (seedTrigger) {
          flow.graph.nodes.unshift(seedTrigger);
          if (!flow.graph.edges.some((e) => e.source === 'node-trigger')) {
            flow.graph.edges.unshift({ id: 'edge-0', source: 'node-trigger', target: 'node-sheets' });
          }
        }
      }
    }
    return flow;
  }

  public getEnrollments(flowId: string, workspaceId?: string): any[] {
    const runs = (this.data.automation_runs || []).filter((r) => r.flow_id === flowId);
    return runs.map((r) => ({
      id: r.id,
      flow_id: r.flow_id,
      recipient_id: r.recipient_id || 'rec-001',
      status: r.status,
      current_node_id: r.current_node_id,
      created_at: r.created_at,
    }));
  }

  public createAutomationFlow(flow: Omit<AutomationFlow, 'id' | 'created_at' | 'updated_at' | 'current_version'>): AutomationFlow {
    const newFlow: AutomationFlow = {
      ...flow,
      id: `flow-${crypto.randomUUID()}`,
      current_version: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.automation_flows) this.data.automation_flows = [];
    this.data.automation_flows.unshift(newFlow);
    this.persist();
    return newFlow;
  }

  public updateAutomationFlow(id: string, workspaceId: string, updates: Partial<AutomationFlow>): AutomationFlow {
    const flow = this.getAutomationFlow(id, workspaceId);
    if (!flow) throw new Error('Automation flow not found');
    Object.assign(flow, updates, { updated_at: new Date().toISOString() });
    if (!this.data.automation_flows) this.data.automation_flows = [];
    if (!this.data.automation_flows.some((f) => f.id === flow.id)) {
      this.data.automation_flows.unshift(flow);
    }
    this.persist();
    return flow;
  }

  // Templates
  public getTemplates(workspaceId?: string): Template[] {
    const templateMap = new Map<string, Template>();

    // 1. Load base starter templates as default fallback
    for (const t of STARTER_TEMPLATES) {
      templateMap.set(t.id, t);
    }

    // 2. Overwrite with any updated templates or user-created templates
    for (const t of (this.data.templates || [])) {
      if (t.is_system || !workspaceId || t.workspace_id === workspaceId) {
        templateMap.set(t.id, t);
      }
    }

    return Array.from(templateMap.values());
  }

  public getTemplate(id: string, workspaceId?: string): Template | undefined {
    // 1. Check if user or system has saved an updated version in database first
    const fromCustom = (this.data.templates || []).find(
      (t) => t.id === id && (t.is_system || !workspaceId || t.workspace_id === workspaceId)
    );
    if (fromCustom) return fromCustom;

    // 2. Fall back to base starter template if never customized
    const fromStarters = STARTER_TEMPLATES.find((t) => t.id === id);
    if (fromStarters) return fromStarters;

    return undefined;
  }

  public createTemplate(tmpl: Omit<Template, 'id' | 'created_at' | 'updated_at'>): Template {
    const newTmpl: Template = {
      ...tmpl,
      id: `tmpl-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.templates) this.data.templates = [];
    this.data.templates.unshift(newTmpl);
    this.persist();
    return newTmpl;
  }

  public updateTemplate(id: string, updates: Partial<Template>): Template {
    if (!this.data.templates) this.data.templates = [];
    let index = this.data.templates.findIndex((t) => t.id === id);
    if (index === -1) {
      const fromStarters = STARTER_TEMPLATES.find((t) => t.id === id);
      if (fromStarters) {
        this.data.templates.push({ ...fromStarters });
        index = this.data.templates.length - 1;
      } else {
        throw new Error('Template not found');
      }
    }
    const updated = {
      ...this.data.templates[index],
      ...updates,
      updated_at: new Date().toISOString(),
    };
    this.data.templates[index] = updated;
    this.persist();
    return updated;
  }

  public deleteTemplate(id: string): void {
    if (!this.data.templates) this.data.templates = [];
    this.data.templates = this.data.templates.filter((t) => t.id !== id);
    this.persist();
  }

  // Segments
  public getSegments(workspaceId: string): Segment[] {
    return (this.data.segments || []).filter((s) => s.workspace_id === workspaceId);
  }

  public getSegment(id: string, workspaceId: string): Segment | undefined {
    return (this.data.segments || []).find((s) => s.id === id && s.workspace_id === workspaceId);
  }

  public createSegment(seg: Omit<Segment, 'id' | 'created_at' | 'updated_at' | 'cached_count'>): Segment {
    const contacts = this.getContacts(seg.workspace_id);
    const count = this.evaluateSegmentCount(seg.conditions, seg.match_type, contacts);

    const newSeg: Segment = {
      ...seg,
      id: `seg-${crypto.randomUUID()}`,
      cached_count: count,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.segments) this.data.segments = [];
    this.data.segments.unshift(newSeg);
    this.persist();
    return newSeg;
  }

  public evaluateSegmentCount(
    conditions: Array<{ field: string; operator: string; value: any }>,
    matchType: 'all' | 'any',
    contacts: Contact[]
  ): number {
    if (!conditions || conditions.length === 0) return contacts.length;

    return contacts.filter((c) => {
      const results = conditions.map((cond) => {
        if (cond.field === 'tag') {
          return c.tags?.includes(cond.value);
        }
        if (cond.field === 'status') {
          return c.status === cond.value;
        }
        if (cond.field === 'email') {
          return c.email.toLowerCase().includes(String(cond.value).toLowerCase());
        }
        return true;
      });

      return matchType === 'all' ? results.every(Boolean) : results.some(Boolean);
    }).length;
  }

  // Forms
  public getForms(workspaceId: string): Form[] {
    return (this.data.forms || []).filter((f) => f.workspace_id === workspaceId);
  }

  public createForm(form: Omit<Form, 'id' | 'created_at' | 'updated_at' | 'submissions_count'>): Form {
    const newForm: Form = {
      ...form,
      id: `form-${crypto.randomUUID()}`,
      submissions_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    if (!this.data.forms) this.data.forms = [];
    this.data.forms.unshift(newForm);
    this.persist();
    return newForm;
  }

  // Audit Logs
  public recordAudit(log: Omit<AuditLog, 'id' | 'created_at'>): AuditLog {
    const audit: AuditLog = {
      ...log,
      id: `log-${crypto.randomUUID()}`,
      created_at: new Date().toISOString(),
    };
    if (!this.data.audit_logs) this.data.audit_logs = [];
    this.data.audit_logs.unshift(audit);
    this.persist();
    return audit;
  }

  public getAuditLogs(workspaceId?: string): AuditLog[] {
    if (!workspaceId) return this.data.audit_logs || [];
    return (this.data.audit_logs || []).filter((l) => l.workspace_id === workspaceId);
  }
}

export const localDb = new LocalDataStore();
export { DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID };
