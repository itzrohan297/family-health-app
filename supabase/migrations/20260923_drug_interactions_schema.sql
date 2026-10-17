-- Migration: Real Drug Interaction Safety Schema
-- Strict Supabase RLS ownership & 100% evidence traceability

CREATE TABLE IF NOT EXISTS public.drug_interaction_checks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    medicine_a_id UUID REFERENCES public.current_medicines(id) ON DELETE CASCADE,
    medicine_b_id UUID REFERENCES public.current_medicines(id) ON DELETE CASCADE,
    medicine_a_name TEXT NOT NULL,
    medicine_b_name TEXT NOT NULL,
    normalized_drug_a TEXT,
    normalized_drug_b TEXT,
    status TEXT NOT NULL CHECK (status IN ('documented_interaction', 'no_documented_interaction_found', 'unable_to_verify', 'normalization_uncertain')),
    interaction_found BOOLEAN NOT NULL DEFAULT FALSE,
    evidence TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'FDA OpenFDA Drug Labeling Database',
    source_url TEXT,
    source_section TEXT,
    source_version TEXT,
    checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.drug_interaction_checks ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Authenticated users access owned drug interaction checks" ON public.drug_interaction_checks;

-- RLS Policy: Users can ONLY access their own family member interaction checks
CREATE POLICY "Authenticated users access owned drug interaction checks"
ON public.drug_interaction_checks
FOR ALL
TO authenticated
USING (
    user_id = auth.uid()
)
WITH CHECK (
    user_id = auth.uid()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_user ON public.drug_interaction_checks(user_id);
CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_member ON public.drug_interaction_checks(family_member_id);
CREATE INDEX IF NOT EXISTS idx_drug_interaction_checks_pair ON public.drug_interaction_checks(medicine_a_id, medicine_b_id);
