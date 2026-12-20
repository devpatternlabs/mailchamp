-- =========================================================================
-- BLUEWAVE AI EMAIL OUTREACH SYSTEM — DATABASE MIGRATION
-- Migration: 001_outreach_automation.sql
-- =========================================================================

-- 1. Automation Workflows
CREATE TABLE IF NOT EXISTS automation_workflows (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    owner_id VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    active BOOLEAN DEFAULT false,
    approved BOOLEAN DEFAULT false,
    interval_seconds INTEGER DEFAULT 10,
    timezone VARCHAR(64) DEFAULT 'Asia/Kolkata',
    last_execution_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_workflows_workspace ON automation_workflows(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workflows_active ON automation_workflows(active);

-- 2. Automation Nodes
CREATE TABLE IF NOT EXISTS automation_nodes (
    id VARCHAR(64) PRIMARY KEY,
    workflow_id VARCHAR(64) NOT NULL REFERENCES automation_workflows(id) ON DELETE CASCADE,
    type VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    position JSONB DEFAULT '{"x": 0, "y": 0}'::jsonb,
    config JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_nodes_workflow ON automation_nodes(workflow_id);

-- 3. Automation Edges
CREATE TABLE IF NOT EXISTS automation_edges (
    id VARCHAR(64) PRIMARY KEY,
    workflow_id VARCHAR(64) NOT NULL REFERENCES automation_workflows(id) ON DELETE CASCADE,
    source_node_id VARCHAR(64) NOT NULL,
    target_node_id VARCHAR(64) NOT NULL,
    source_handle VARCHAR(64),
    target_handle VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_edges_workflow ON automation_edges(workflow_id);

-- 4. Google OAuth Connections
CREATE TABLE IF NOT EXISTS google_connections (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    google_account_email VARCHAR(255) NOT NULL,
    encrypted_refresh_token TEXT NOT NULL,
    scopes TEXT[] DEFAULT ARRAY[]::TEXT[],
    connection_status VARCHAR(32) DEFAULT 'connected', -- 'connected', 'disconnected', 'expired', 'revoked'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_google_connections_ws ON google_connections(workspace_id);

-- 5. Google Sheet Sources
CREATE TABLE IF NOT EXISTS google_sheet_sources (
    id VARCHAR(64) PRIMARY KEY,
    workflow_id VARCHAR(64) NOT NULL REFERENCES automation_workflows(id) ON DELETE CASCADE,
    spreadsheet_id VARCHAR(128) NOT NULL,
    sheet_tab_id VARCHAR(64) DEFAULT '0',
    sheet_name VARCHAR(128) DEFAULT 'Sheet1',
    column_mapping JSONB DEFAULT '{"name":"Name","email":"Mail ID","company":"Company","info":"Business Information","status":"Sent"}'::jsonb,
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_sheet_sources_workflow ON google_sheet_sources(workflow_id);

-- 6. Outreach Campaigns
CREATE TABLE IF NOT EXISTS outreach_campaigns (
    id VARCHAR(64) PRIMARY KEY,
    workflow_id VARCHAR(64) NOT NULL REFERENCES automation_workflows(id) ON DELETE CASCADE,
    sender_connection_id VARCHAR(64),
    campaign_status VARCHAR(32) DEFAULT 'draft', -- 'draft', 'active', 'paused', 'completed'
    approval_status VARCHAR(32) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    min_send_interval_ms INTEGER DEFAULT 10000, -- minimum 10 seconds between send submissions
    next_allowed_send_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    daily_send_limit INTEGER DEFAULT 100,
    sent_today INTEGER DEFAULT 0,
    email_prompt TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_workflow ON outreach_campaigns(workflow_id);
CREATE INDEX IF NOT EXISTS idx_outreach_campaigns_status ON outreach_campaigns(campaign_status, approval_status);

-- 7. Outreach Contacts (With Atomic Claiming & Anti-Duplicate Unique Constraint)
CREATE TABLE IF NOT EXISTS outreach_contacts (
    id VARCHAR(64) PRIMARY KEY,
    campaign_id VARCHAR(64) NOT NULL REFERENCES outreach_campaigns(id) ON DELETE CASCADE,
    source_contact_id VARCHAR(128),
    source_row_reference INTEGER NOT NULL,
    normalized_email VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    company VARCHAR(255),
    info TEXT,
    website VARCHAR(255),
    status VARCHAR(32) DEFAULT 'PENDING', -- PENDING, PROCESSING, DRAFT, SENT, FAILED, UNKNOWN, SYNC_PENDING, SKIPPED, UNSUBSCRIBED
    sync_status VARCHAR(32) DEFAULT 'SYNCED', -- SYNCED, SYNC_PENDING, SYNC_FAILED
    processing_started_at TIMESTAMPTZ,
    last_attempt_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    gmail_message_id VARCHAR(128),
    subject VARCHAR(255),
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    -- Database-level anti-duplicate prevention constraint:
    CONSTRAINT uq_campaign_normalized_email UNIQUE (campaign_id, normalized_email)
);

CREATE INDEX IF NOT EXISTS idx_outreach_contacts_campaign_status ON outreach_contacts(campaign_id, status);
CREATE INDEX IF NOT EXISTS idx_outreach_contacts_normalized_email ON outreach_contacts(normalized_email);

-- 8. Generated Emails (Gemini Output Store)
CREATE TABLE IF NOT EXISTS generated_emails (
    id VARCHAR(64) PRIMARY KEY,
    contact_id VARCHAR(64) NOT NULL REFERENCES outreach_contacts(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    html_body TEXT NOT NULL,
    text_body TEXT NOT NULL,
    generation_model VARCHAR(64) DEFAULT 'gemini-2.5-flash',
    prompt_tokens INTEGER DEFAULT 0,
    candidate_tokens INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_generated_emails_contact ON generated_emails(contact_id);

-- 9. Email Send Attempts (Idempotency and Audit Tracking)
CREATE TABLE IF NOT EXISTS email_send_attempts (
    id VARCHAR(64) PRIMARY KEY,
    campaign_id VARCHAR(64) NOT NULL REFERENCES outreach_campaigns(id) ON DELETE CASCADE,
    contact_id VARCHAR(64) NOT NULL REFERENCES outreach_contacts(id) ON DELETE CASCADE,
    generated_email_id VARCHAR(64) REFERENCES generated_emails(id) ON DELETE SET NULL,
    mime_message_id VARCHAR(255),
    gmail_message_id VARCHAR(128),
    status VARCHAR(32) NOT NULL, -- 'SUBMITTED', 'DELIVERED', 'FAILED', 'UNKNOWN'
    attempted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_send_attempts_contact ON email_send_attempts(contact_id);
CREATE INDEX IF NOT EXISTS idx_send_attempts_gmail_msg ON email_send_attempts(gmail_message_id);

-- 10. Automation Executions
CREATE TABLE IF NOT EXISTS automation_executions (
    id VARCHAR(64) PRIMARY KEY,
    workflow_id VARCHAR(64) NOT NULL REFERENCES automation_workflows(id) ON DELETE CASCADE,
    status VARCHAR(32) DEFAULT 'running', -- 'running', 'completed', 'failed', 'partial'
    trigger VARCHAR(32) DEFAULT 'schedule', -- 'schedule', 'manual', 'webhook', 'test'
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    error_message TEXT,
    stats JSONB DEFAULT '{"itemsIn": 0, "itemsOut": 0, "emailsSent": 0, "draftsCreated": 0, "errorsCount": 0}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_executions_workflow ON automation_executions(workflow_id);

-- 11. Automation Node Executions
CREATE TABLE IF NOT EXISTS automation_node_executions (
    id VARCHAR(64) PRIMARY KEY,
    execution_id VARCHAR(64) NOT NULL REFERENCES automation_executions(id) ON DELETE CASCADE,
    node_id VARCHAR(64) NOT NULL,
    node_type VARCHAR(64) NOT NULL,
    status VARCHAR(32) DEFAULT 'running', -- 'running', 'success', 'failed', 'skipped'
    input_json JSONB DEFAULT '[]'::jsonb,
    output_json JSONB DEFAULT '[]'::jsonb,
    started_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_node_executions_execution ON automation_node_executions(execution_id);

-- 12. Contact Suppression
CREATE TABLE IF NOT EXISTS contact_suppression (
    id VARCHAR(64) PRIMARY KEY,
    workspace_id VARCHAR(64) NOT NULL,
    normalized_email VARCHAR(255) NOT NULL,
    reason VARCHAR(128) DEFAULT 'unsubscribed', -- 'unsubscribed', 'bounced', 'complaint', 'manual'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_suppression_workspace_email UNIQUE (workspace_id, normalized_email)
);

CREATE INDEX IF NOT EXISTS idx_suppression_ws_email ON contact_suppression(workspace_id, normalized_email);
