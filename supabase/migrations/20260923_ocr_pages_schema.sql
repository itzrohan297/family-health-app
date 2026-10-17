-- 1. Create medical_document_pages table if not exists
CREATE TABLE IF NOT EXISTS public.medical_document_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES public.health_reports(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    raw_text TEXT NOT NULL DEFAULT '',
    ocr_confidence FLOAT NOT NULL DEFAULT 0.0,
    detected_language TEXT NOT NULL DEFAULT 'unknown',
    status TEXT NOT NULL DEFAULT 'completed', -- completed, low_confidence, failed
    error_message TEXT,
    processing_time_ms FLOAT NOT NULL DEFAULT 0.0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_report_page UNIQUE(report_id, page_number)
);

-- Indexes for medical_document_pages
CREATE INDEX IF NOT EXISTS idx_medical_document_pages_report_id ON public.medical_document_pages(report_id);

-- 2. Safely add OCR metadata fields to health_reports if missing
ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS ocr_status TEXT DEFAULT 'uploaded';
ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS page_count INT DEFAULT 0;
ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS detected_language TEXT DEFAULT 'unknown';
ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS ocr_completed_at TIMESTAMPTZ;
ALTER TABLE public.health_reports ADD COLUMN IF NOT EXISTS ocr_error TEXT;

-- 3. Enable RLS on medical_document_pages
ALTER TABLE public.medical_document_pages ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if exists
DROP POLICY IF EXISTS "Users can access medical document pages of owned family members" ON public.medical_document_pages;

-- Create RLS Policy for medical_document_pages
CREATE POLICY "Users can access medical document pages of owned family members"
ON public.medical_document_pages FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.health_reports hr
    JOIN public.family_members fm ON fm.id = hr.member_id
    WHERE hr.id = medical_document_pages.report_id
      AND fm.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.health_reports hr
    JOIN public.family_members fm ON fm.id = hr.member_id
    WHERE hr.id = medical_document_pages.report_id
      AND fm.user_id = auth.uid()
  )
);
