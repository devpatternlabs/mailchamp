// Unified Database Repository Interface for Bluewave
import { localDb, DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID } from './store';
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

export const isProduction = process.env.DATA_LAYER_MODE === 'production' && Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

export const db = {
  // Users & Auth
  async getUsers(): Promise<User[]> {
    return localDb.getUsers();
  },
  async getUserByEmail(email: string): Promise<User | null> {
    return localDb.getUserByEmail(email) || null;
  },
  async createUser(user: Omit<User, 'id' | 'created_at'>): Promise<User> {
    return localDb.createUser(user);
  },
  async updateUser(userId: string, updates: Partial<User>): Promise<User | null> {
    return localDb.updateUser(userId, updates) || null;
  },

  // Tenancy & Workspaces
  async getWorkspace(id: string): Promise<Workspace | null> {
    return localDb.getWorkspace(id) || null;
  },
  async getWorkspaces(): Promise<Workspace[]> {
    return localDb.getWorkspaces();
  },
  async createWorkspace(ws: Omit<Workspace, 'id' | 'created_at' | 'updated_at'>): Promise<Workspace> {
    return localDb.createWorkspace(ws);
  },
  async updateWorkspace(id: string, updates: Partial<Workspace>): Promise<Workspace> {
    return localDb.updateWorkspace(id, updates);
  },
  async getMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    return localDb.getMembers(workspaceId);
  },
  async addMember(member: WorkspaceMember): Promise<WorkspaceMember> {
    return localDb.addMember(member);
  },

  // Contacts CRM
  async getContacts(workspaceId: string, filter?: { status?: string; tag?: string; search?: string }): Promise<Contact[]> {
    return localDb.getContacts(workspaceId, filter);
  },
  async getContact(id: string, workspaceId: string): Promise<Contact | null> {
    return localDb.getContact(id, workspaceId) || null;
  },
  async getContactByEmail(email: string, workspaceId: string): Promise<Contact | null> {
    return localDb.getContactByEmail(email, workspaceId) || null;
  },
  async createContact(contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>): Promise<Contact> {
    return localDb.createContact(contact);
  },
  async updateContact(id: string, workspaceId: string, updates: Partial<Contact>): Promise<Contact> {
    return localDb.updateContact(id, workspaceId, updates);
  },
  async unsubscribeContact(email: string, workspaceId: string, reason?: string): Promise<void> {
    return localDb.unsubscribeContact(email, workspaceId, reason);
  },

  // Tags
  async getTags(workspaceId: string): Promise<Tag[]> {
    return localDb.getTags(workspaceId);
  },
  async createTag(workspaceId: string, name: string, color?: string): Promise<Tag> {
    return localDb.createTag(workspaceId, name, color);
  },

  // Suppressions
  async isSuppressed(workspaceId: string, email: string): Promise<boolean> {
    return localDb.isSuppressed(workspaceId, email);
  },
  async getSuppressions(workspaceId: string): Promise<Suppression[]> {
    return localDb.getSuppressions(workspaceId);
  },
  async addSuppression(
    workspaceId: string,
    email: string,
    reason: 'unsubscribe' | 'hard_bounce' | 'complaint' | 'manual',
    evidence?: string
  ): Promise<Suppression> {
    return localDb.addSuppression(workspaceId, email, reason, evidence);
  },

  // Sender Domains
  async getSenderDomains(workspaceId: string): Promise<SenderDomain[]> {
    return localDb.getSenderDomains(workspaceId);
  },
  async addSenderDomain(workspaceId: string, domain: string): Promise<SenderDomain> {
    return localDb.addSenderDomain(workspaceId, domain);
  },
  async verifySenderDomain(workspaceId: string, domainId: string): Promise<SenderDomain> {
    return localDb.verifySenderDomain(workspaceId, domainId);
  },

  // Email Provider Settings
  async getEmailProvider(workspaceId: string): Promise<EmailProviderConfig | null> {
    return localDb.getEmailProvider(workspaceId) || null;
  },
  async getEmailProviders(workspaceId?: string): Promise<EmailProviderConfig[]> {
    return localDb.getEmailProviders(workspaceId);
  },
  async saveEmailProvider(config: Partial<EmailProviderConfig> & { workspace_id: string }): Promise<EmailProviderConfig> {
    return localDb.saveEmailProvider(config);
  },
  async recordEmailMessage(msg: Omit<EmailMessage, 'id' | 'sent_at'>): Promise<EmailMessage> {
    return localDb.recordEmailMessage(msg);
  },
  async getEmailMessages(workspaceId: string): Promise<EmailMessage[]> {
    return localDb.getEmailMessages(workspaceId);
  },

  // Campaigns
  async getCampaigns(workspaceId: string, status?: string): Promise<Campaign[]> {
    return localDb.getCampaigns(workspaceId, status);
  },
  async getCampaign(id: string, workspaceId?: string): Promise<Campaign | null> {
    return localDb.getCampaign(id, workspaceId) || null;
  },
  async createCampaign(
    campaign: Omit<
      Campaign,
      | 'id'
      | 'created_at'
      | 'updated_at'
      | 'total_recipients'
      | 'delivered_count'
      | 'opened_count'
      | 'clicked_count'
      | 'bounced_count'
      | 'unsubscribed_count'
      | 'complained_count'
    >
  ): Promise<Campaign> {
    return localDb.createCampaign(campaign);
  },
  async updateCampaign(id: string, workspaceId: string, updates: Partial<Campaign>): Promise<Campaign> {
    return localDb.updateCampaign(id, workspaceId, updates);
  },
  async deleteCampaign(id: string, workspaceId: string): Promise<void> {
    return localDb.deleteCampaign(id, workspaceId);
  },

  // Campaign Recipients
  async getRecipients(campaignId: string, workspaceId: string): Promise<CampaignRecipient[]> {
    return localDb.getRecipients(campaignId, workspaceId);
  },
  async getRecipientByToken(token: string) {
    return localDb.getRecipientByToken(token);
  },
  async createRecipientsBatch(recipients: Array<Omit<CampaignRecipient, 'id' | 'created_at'>>): Promise<CampaignRecipient[]> {
    return localDb.createRecipientsBatch(recipients);
  },
  async updateRecipient(id: string, updates: Partial<CampaignRecipient>): Promise<CampaignRecipient> {
    return localDb.updateRecipient(id, updates);
  },

  // Events & Webhooks
  async recordSendingEvent(event: Omit<EmailEvent, 'id' | 'occurred_at'>): Promise<EmailEvent> {
    return localDb.recordSendingEvent(event);
  },
  async getEventsForCampaign(campaignId: string, workspaceId: string): Promise<EmailEvent[]> {
    return localDb.getEventsForCampaign(campaignId, workspaceId);
  },

  // Automations
  async getAutomationFlows(workspaceId: string): Promise<AutomationFlow[]> {
    return localDb.getAutomationFlows(workspaceId);
  },
  async getAutomationFlow(id: string, workspaceId?: string): Promise<AutomationFlow | null> {
    return localDb.getAutomationFlow(id, workspaceId) || null;
  },
  async createAutomationFlow(flow: Omit<AutomationFlow, 'id' | 'created_at' | 'updated_at' | 'current_version'>): Promise<AutomationFlow> {
    return localDb.createAutomationFlow(flow);
  },
  async updateAutomationFlow(id: string, workspaceId: string, updates: Partial<AutomationFlow>): Promise<AutomationFlow> {
    return localDb.updateAutomationFlow(id, workspaceId, updates);
  },

  // Templates
  async getTemplates(workspaceId?: string): Promise<Template[]> {
    return localDb.getTemplates(workspaceId);
  },
  async getTemplate(id: string, workspaceId?: string): Promise<Template | null> {
    return localDb.getTemplate(id, workspaceId) || null;
  },
  async createTemplate(tmpl: Omit<Template, 'id' | 'created_at' | 'updated_at'>): Promise<Template> {
    return localDb.createTemplate(tmpl);
  },
  async updateTemplate(id: string, updates: Partial<Template>): Promise<Template> {
    return localDb.updateTemplate(id, updates);
  },
  async deleteTemplate(id: string): Promise<void> {
    return localDb.deleteTemplate(id);
  },

  // Segments
  async getSegments(workspaceId: string): Promise<Segment[]> {
    return localDb.getSegments(workspaceId);
  },
  async getSegment(id: string, workspaceId: string): Promise<Segment | null> {
    return localDb.getSegment(id, workspaceId) || null;
  },
  async createSegment(seg: Omit<Segment, 'id' | 'created_at' | 'updated_at' | 'cached_count'>): Promise<Segment> {
    return localDb.createSegment(seg);
  },

  // Forms
  async getForms(workspaceId: string): Promise<Form[]> {
    return localDb.getForms(workspaceId);
  },
  async createForm(form: Omit<Form, 'id' | 'created_at' | 'updated_at' | 'submissions_count'>): Promise<Form> {
    return localDb.createForm(form);
  },

  // Audit Logs
  async recordAudit(log: Omit<AuditLog, 'id' | 'created_at'>): Promise<AuditLog> {
    return localDb.recordAudit(log);
  },
  async getAuditLogs(workspaceId?: string): Promise<AuditLog[]> {
    return localDb.getAuditLogs(workspaceId);
  },

  // Demo reset
  resetDemo(): void {
    localDb.resetToSeed();
  },
};

export { DEFAULT_WORKSPACE_ID, DEFAULT_USER_ID };
