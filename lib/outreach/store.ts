// Persistent Outreach Data Store & Atomic Contact Claiming Engine
import fs from 'fs';
import path from 'path';
import {
  OutreachCampaign,
  OutreachContact,
  GeneratedEmailRecord,
  EmailSendAttempt,
  GoogleSheetSourceConfig,
  GoogleConnectionRecord,
  ContactSuppressionRecord,
  OutreachContactStatus,
} from './types';

const IS_VERCEL = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', '.data') : path.join(process.cwd(), '.data');
const OUTREACH_DB_FILE = path.join(DATA_DIR, 'outreach_db.json');

interface OutreachDatabaseData {
  campaigns: OutreachCampaign[];
  contacts: OutreachContact[];
  generated_emails: GeneratedEmailRecord[];
  send_attempts: EmailSendAttempt[];
  sheet_sources: GoogleSheetSourceConfig[];
  google_connections: GoogleConnectionRecord[];
  suppressions: ContactSuppressionRecord[];
}

const DEFAULT_DB_DATA: OutreachDatabaseData = {
  campaigns: [],
  contacts: [],
  generated_emails: [],
  send_attempts: [],
  sheet_sources: [],
  google_connections: [],
  suppressions: [],
};

class OutreachStore {
  private data: OutreachDatabaseData = DEFAULT_DB_DATA;
  private isLoaded = false;
  private claimLock = false;

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(OUTREACH_DB_FILE)) {
        const raw = fs.readFileSync(OUTREACH_DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (!this.data.campaigns) this.data.campaigns = [];
        if (!this.data.contacts) this.data.contacts = [];
        if (!this.data.generated_emails) this.data.generated_emails = [];
        if (!this.data.send_attempts) this.data.send_attempts = [];
        if (!this.data.sheet_sources) this.data.sheet_sources = [];
        if (!this.data.google_connections) this.data.google_connections = [];
        if (!this.data.suppressions) this.data.suppressions = [];
        this.isLoaded = true;
      } else {
        this.save();
      }
    } catch (e) {
      console.warn('[OutreachStore] Falling back to in-memory store:', e);
      this.data = DEFAULT_DB_DATA;
    }
  }

  private save() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(OUTREACH_DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.warn('[OutreachStore] Write error:', e);
    }
  }

  // ==========================================
  // CAMPAIGNS
  // ==========================================
  public getCampaignByWorkflowId(workflowId: string): OutreachCampaign | null {
    this.load();
    return this.data.campaigns.find((c) => c.workflow_id === workflowId) || null;
  }

  public getCampaign(id: string): OutreachCampaign | null {
    this.load();
    const direct = this.data.campaigns.find((c) => c.id === id);
    if (direct) return direct;
    return this.data.campaigns.find((c) => c.workflow_id === id) || null;
  }

  public upsertCampaign(campaign: OutreachCampaign): OutreachCampaign {
    this.load();
    const idx = this.data.campaigns.findIndex(
      (c) => c.id === campaign.id || c.workflow_id === campaign.workflow_id
    );
    if (idx >= 0) {
      this.data.campaigns[idx] = {
        ...this.data.campaigns[idx],
        ...campaign,
        updated_at: new Date().toISOString(),
      };
    } else {
      this.data.campaigns.push(campaign);
    }
    this.save();
    return campaign;
  }

  // ==========================================
  // GOOGLE CONNECTIONS
  // ==========================================
  public getGoogleConnection(workspaceId: string): GoogleConnectionRecord | null {
    this.load();
    const conn = this.data.google_connections.find((c) => c.workspace_id === workspaceId);
    if (conn && conn.connection_status === 'connected') return conn;
    return null;
  }

  public upsertGoogleConnection(conn: GoogleConnectionRecord): GoogleConnectionRecord {
    this.load();
    const idx = this.data.google_connections.findIndex(
      (c) => c.id === conn.id || c.workspace_id === conn.workspace_id
    );
    if (idx >= 0) {
      this.data.google_connections[idx] = {
        ...this.data.google_connections[idx],
        ...conn,
        updated_at: new Date().toISOString(),
      };
    } else {
      this.data.google_connections.push(conn);
    }
    this.save();
    return conn;
  }

  public disconnectGoogleConnection(workspaceId: string): void {
    this.load();
    const idx = this.data.google_connections.findIndex((c) => c.workspace_id === workspaceId);
    if (idx >= 0) {
      this.data.google_connections[idx].connection_status = 'disconnected';
      this.data.google_connections[idx].updated_at = new Date().toISOString();
      this.save();
    }
  }

  // ==========================================
  // SHEET SOURCES
  // ==========================================
  public getSheetSource(workflowId: string): GoogleSheetSourceConfig | null {
    this.load();
    return this.data.sheet_sources.find((s) => s.workflow_id === workflowId) || null;
  }

  public upsertSheetSource(source: GoogleSheetSourceConfig): GoogleSheetSourceConfig {
    this.load();
    const idx = this.data.sheet_sources.findIndex(
      (s) => s.id === source.id || s.workflow_id === source.workflow_id
    );
    if (idx >= 0) {
      this.data.sheet_sources[idx] = {
        ...this.data.sheet_sources[idx],
        ...source,
      };
    } else {
      this.data.sheet_sources.push(source);
    }
    this.save();
    return source;
  }

  // ==========================================
  // CONTACTS & SYNC
  // ==========================================
  public getContacts(campaignId: string): OutreachContact[] {
    this.load();
    return this.data.contacts.filter((c) => c.campaign_id === campaignId);
  }

  public getAllContacts(): OutreachContact[] {
    this.load();
    return this.data.contacts;
  }

  public getContactById(id: string): OutreachContact | null {
    this.load();
    return this.data.contacts.find((c) => c.id === id) || null;
  }

  public upsertContact(contact: OutreachContact): OutreachContact {
    this.load();
    const idx = this.data.contacts.findIndex(
      (c) =>
        c.id === contact.id ||
        (c.campaign_id === contact.campaign_id && c.normalized_email === contact.normalized_email)
    );
    if (idx >= 0) {
      this.data.contacts[idx] = {
        ...this.data.contacts[idx],
        ...contact,
        updated_at: new Date().toISOString(),
      };
    } else {
      this.data.contacts.push(contact);
    }
    this.save();
    return contact;
  }

  public batchUpsertContacts(contacts: OutreachContact[]): void {
    this.load();
    for (const contact of contacts) {
      const idx = this.data.contacts.findIndex(
        (c) =>
          c.id === contact.id ||
          (c.campaign_id === contact.campaign_id && c.normalized_email === contact.normalized_email)
      );
      if (idx >= 0) {
        this.data.contacts[idx] = {
          ...this.data.contacts[idx],
          ...contact,
          updated_at: new Date().toISOString(),
        };
      } else {
        this.data.contacts.push(contact);
      }
    }
    this.save();
  }

  // ==========================================
  // ATOMIC CONTACT CLAIM FOR DISPATCH
  // ==========================================
  public claimNextPendingContact(campaignId: string): OutreachContact | null {
    this.load();
    if (this.claimLock) return null;
    this.claimLock = true;

    try {
      const now = new Date();
      const contact = this.data.contacts.find((c) => {
        if (c.campaign_id !== campaignId) return false;
        if (c.status !== 'PENDING') return false;

        // If currently claimed, ensure lease hasn't expired (5 min lock)
        if (c.processing_started_at) {
          const started = new Date(c.processing_started_at).getTime();
          if (now.getTime() - started < 5 * 60 * 1000) {
            return false;
          }
        }
        return true;
      });

      if (contact) {
        contact.processing_started_at = now.toISOString();
        contact.last_attempt_at = now.toISOString();
        this.save();
        return contact;
      }
      return null;
    } finally {
      this.claimLock = false;
    }
  }

  public updateContactStatus(
    contactId: string,
    status: OutreachContactStatus,
    extra?: {
      gmail_message_id?: string;
      subject?: string;
      error_message?: string;
      sync_status?: 'SYNCED' | 'FAILED' | 'PENDING';
    }
  ): void {
    this.load();
    const contact = this.data.contacts.find((c) => c.id === contactId);
    if (!contact) return;

    contact.status = status;
    contact.updated_at = new Date().toISOString();
    if (status === 'SENT') {
      contact.sent_at = new Date().toISOString();
    }
    if (extra?.gmail_message_id) contact.gmail_message_id = extra.gmail_message_id;
    if (extra?.subject) contact.subject = extra.subject;
    if (extra?.error_message !== undefined) contact.error_message = extra.error_message;
    if (extra?.sync_status) contact.sync_status = extra.sync_status;

    contact.processing_started_at = null;
    this.save();
  }

  // ==========================================
  // GENERATED EMAILS & ATTEMPTS
  // ==========================================
  public saveGeneratedEmail(record: GeneratedEmailRecord): void {
    this.load();
    const idx = this.data.generated_emails.findIndex(
      (e) => e.campaign_id === record.campaign_id && e.contact_id === record.contact_id
    );
    if (idx >= 0) {
      this.data.generated_emails[idx] = record;
    } else {
      this.data.generated_emails.push(record);
    }
    this.save();
  }

  public getGeneratedEmail(contactId: string): GeneratedEmailRecord | null {
    this.load();
    return this.data.generated_emails.find((e) => e.contact_id === contactId) || null;
  }

  public recordSendAttempt(attempt: EmailSendAttempt): void {
    this.load();
    this.data.send_attempts.push(attempt);
    this.save();
  }

  // ==========================================
  // SUPPRESSION LIST
  // ==========================================
  public isEmailSuppressed(email: string): boolean {
    this.load();
    const normalized = email.toLowerCase().trim();
    return this.data.suppressions.some((s) => s.normalized_email === normalized);
  }

  public addSuppression(email: string, reason: string): void {
    this.load();
    const normalized = email.toLowerCase().trim();
    if (!this.isEmailSuppressed(normalized)) {
      this.data.suppressions.push({
        id: `sup-${Date.now()}`,
        normalized_email: normalized,
        reason,
        created_at: new Date().toISOString(),
      });
      this.save();
    }
  }
}

export const outreachStore = new OutreachStore();
