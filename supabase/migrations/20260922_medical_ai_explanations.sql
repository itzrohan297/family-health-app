-- Create medical_ai_explanations table for AI explanation persistence
CREATE TABLE IF NOT EXISTS public.medical_ai_explanations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
    language TEXT NOT NULL DEFAULT 'en',
    provider_name TEXT NOT NULL DEFAULT 'LocalSafeAIProvider',
    explanation_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_report_ai_explanation UNIQUE(report_id, language)
);

-- Enable RLS
ALTER TABLE public.medical_ai_explanations ENABLE ROW LEVEL SECURITY;

-- RLS Policy for medical_ai_explanations
DROP POLICY IF EXISTS "Authenticated users access owned medical ai explanations" ON public.medical_ai_explanations;
CREATE POLICY "Authenticated users access owned medical ai explanations"
ON public.medical_ai_explanations
FOR ALL
TO authenticated
USING (
    report_id IN (
        SELECT hr.id FROM public.health_reports hr
        JOIN public.family_members fm ON hr.member_id = fm.id
        WHERE fm.user_id = auth.uid()
    )
)
WITH CHECK (
    report_id IN (
        SELECT hr.id FROM public.health_reports hr
        JOIN public.family_members fm ON hr.member_id = fm.id
        WHERE fm.user_id = auth.uid()
    )
);
