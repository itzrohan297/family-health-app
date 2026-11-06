-- Migration: 20261106_whatsapp_tables.sql
-- Description: Production tables for Meta WhatsApp Cloud API integration, message delivery tracking, webhook audit logging, and user alert preferences.

-- 1. WhatsApp Notification Preferences
CREATE TABLE IF NOT EXISTS whatsapp_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  is_verified BOOLEAN DEFAULT FALSE,
  medication_reminders_enabled BOOLEAN DEFAULT TRUE,
  emergency_alerts_enabled BOOLEAN DEFAULT TRUE,
  checkup_reminders_enabled BOOLEAN DEFAULT TRUE,
  consent_given_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE whatsapp_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own WhatsApp preferences"
  ON whatsapp_preferences
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 2. WhatsApp Message Audit & Delivery Log
-- Note: status transitions from 'queued' -> 'dispatched' -> 'sent' -> 'delivered' -> 'read' (or 'failed')
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_phone TEXT NOT NULL,
  message_type TEXT NOT NULL DEFAULT 'text', -- 'test', 'medication_reminder', 'emergency_alert', 'verification', 'general'
  template_name TEXT,
  body_preview TEXT,
  meta_message_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'queued', -- 'queued', 'dispatched', 'sent', 'delivered', 'read', 'failed'
  error_details JSONB,
  idempotency_key TEXT UNIQUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  dispatched_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE whatsapp_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own WhatsApp message history"
  ON whatsapp_messages
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own WhatsApp messages"
  ON whatsapp_messages
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 3. Raw Webhook Event Ingestion Log (for auditing, debugging, and idempotent processing)
CREATE TABLE IF NOT EXISTS whatsapp_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meta_message_id TEXT,
  event_type TEXT NOT NULL, -- 'status_update', 'incoming_message', 'billing', 'unknown'
  raw_payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE whatsapp_webhook_events ENABLE ROW LEVEL SECURITY;

-- Webhook events can be queried by service role or authenticated users when matched
CREATE POLICY "Authenticated users can view events for their messages"
  ON whatsapp_webhook_events
  FOR SELECT
  TO authenticated
  USING (
    meta_message_id IN (
      SELECT meta_message_id FROM whatsapp_messages WHERE user_id = auth.uid()
    )
  );

-- Indexes for lightning fast lookups
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_user_id ON whatsapp_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_meta_id ON whatsapp_messages(meta_message_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_idempotency ON whatsapp_messages(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_status ON whatsapp_messages(status);
CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_created_at ON whatsapp_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_events_meta_id ON whatsapp_webhook_events(meta_message_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_webhook_events_created_at ON whatsapp_webhook_events(created_at DESC);
