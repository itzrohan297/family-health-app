-- Migration: Health Metrics & Trend Analysis Schema
-- Strict Supabase RLS ownership & source document traceability

-- Ensure health_metrics table exists with strict RLS policies
CREATE TABLE IF NOT EXISTS public.health_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES public.health_reports(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    metric_name TEXT NOT NULL,
    metric_value TEXT,
    metric_unit TEXT,
    normal_min DOUBLE PRECISION,
    normal_max DOUBLE PRECISION,
    test_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.health_metrics ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Authenticated users access owned health metrics" ON public.health_metrics;

-- RLS Policy: Authenticated users access only owned family member metrics
CREATE POLICY "Authenticated users access owned health metrics"
ON public.health_metrics
FOR ALL
TO authenticated
USING (
    member_id IN (
        SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
)
WITH CHECK (
    member_id IN (
        SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
);

-- Indexes for fast query performance
CREATE INDEX IF NOT EXISTS idx_health_metrics_member ON public.health_metrics(member_id);
CREATE INDEX IF NOT EXISTS idx_health_metrics_report ON public.health_metrics(report_id);
CREATE INDEX IF NOT EXISTS idx_health_metrics_name ON public.health_metrics(metric_name);
