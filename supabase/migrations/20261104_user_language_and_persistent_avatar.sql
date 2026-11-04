-- Migration: 20261104_user_language_and_persistent_avatar.sql
-- Description: Adds preferred_language, avatar_storage_path to user_profiles and establishes audit_logs table with strict RLS.

-- 1. Extend user_profiles with persistent storage reference and language preference
ALTER TABLE public.user_profiles
ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en',
ADD COLUMN IF NOT EXISTS avatar_storage_path TEXT;

-- 2. Create audit_logs table for access, export, and security action logging
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Enable RLS on audit_logs
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 4. RLS policies for audit_logs
DROP POLICY IF EXISTS "Users can view only their own audit logs" ON public.audit_logs;
CREATE POLICY "Users can view only their own audit logs"
    ON public.audit_logs
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create their own audit logs" ON public.audit_logs;
CREATE POLICY "Users can create their own audit logs"
    ON public.audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- 5. Indexes for audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
