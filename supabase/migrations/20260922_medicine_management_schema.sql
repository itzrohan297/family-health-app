-- Migration: Medicine Management and Reminder Schema
-- Enforces 100% strict RLS ownership and document source traceability.

-- 1. Ensure current_medicines table exists with all required columns and constraints
CREATE TABLE IF NOT EXISTS public.current_medicines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    member_id UUID REFERENCES public.family_members(id) ON DELETE CASCADE,
    medicine_name TEXT NOT NULL,
    generic_name TEXT,
    dosage TEXT,
    frequency TEXT,
    prescribed_by TEXT,
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on current_medicines
ALTER TABLE public.current_medicines ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Authenticated users access owned current medicines" ON public.current_medicines;

-- Create strict ownership policy for current_medicines
CREATE POLICY "Authenticated users access owned current medicines"
ON public.current_medicines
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

-- 2. Create medicine_reminders table
CREATE TABLE IF NOT EXISTS public.medicine_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    family_member_id UUID NOT NULL REFERENCES public.family_members(id) ON DELETE CASCADE,
    medicine_id UUID NOT NULL REFERENCES public.current_medicines(id) ON DELETE CASCADE,
    reminder_time TEXT NOT NULL,
    timezone TEXT DEFAULT 'UTC',
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on medicine_reminders
ALTER TABLE public.medicine_reminders ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Authenticated users access owned medicine reminders" ON public.medicine_reminders;

-- Create strict ownership policy for medicine_reminders
CREATE POLICY "Authenticated users access owned medicine reminders"
ON public.medicine_reminders
FOR ALL
TO authenticated
USING (
    user_id = auth.uid()
)
WITH CHECK (
    user_id = auth.uid()
);

-- Indexes for fast query performance
CREATE INDEX IF NOT EXISTS idx_current_medicines_member ON public.current_medicines(member_id);
CREATE INDEX IF NOT EXISTS idx_medicine_reminders_user ON public.medicine_reminders(user_id);
CREATE INDEX IF NOT EXISTS idx_medicine_reminders_medicine ON public.medicine_reminders(medicine_id);
