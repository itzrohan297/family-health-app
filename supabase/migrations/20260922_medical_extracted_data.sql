-- Create medical_extracted_data table for structured extraction persistence
CREATE TABLE IF NOT EXISTS public.medical_extracted_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
    extraction_status TEXT NOT NULL DEFAULT 'completed',
    patient_name TEXT,
    doctor_name TEXT,
    hospital_name TEXT,
    document_date TEXT,
    structured_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_report_extraction UNIQUE(report_id)
);

-- Enable RLS
ALTER TABLE public.medical_extracted_data ENABLE ROW LEVEL SECURITY;

-- RLS Policy for medical_extracted_data
DROP POLICY IF EXISTS "Authenticated users access owned medical extraction data" ON public.medical_extracted_data;
CREATE POLICY "Authenticated users access owned medical extraction data"
ON public.medical_extracted_data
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
