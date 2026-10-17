-- Create medical_document_pages table for page-level OCR results
CREATE TABLE IF NOT EXISTS public.medical_document_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
    page_number INTEGER NOT NULL,
    raw_text TEXT NOT NULL DEFAULT '',
    confidence DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    detected_language TEXT NOT NULL DEFAULT 'unknown',
    status TEXT NOT NULL DEFAULT 'completed',
    error TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unique_report_page UNIQUE(report_id, page_number)
);

-- Enable RLS
ALTER TABLE public.medical_document_pages ENABLE ROW LEVEL SECURITY;

-- RLS Policy for medical_document_pages
DROP POLICY IF EXISTS "Authenticated users access owned document pages" ON public.medical_document_pages;
CREATE POLICY "Authenticated users access owned document pages"
ON public.medical_document_pages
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
