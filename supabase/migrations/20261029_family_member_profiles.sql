-- Migration: Add username and avatar_url to family_members table
-- Adds unique username and profile avatar support for personal member profiles

ALTER TABLE public.family_members
ADD COLUMN IF NOT EXISTS username TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Create case-insensitive unique index on normalized username (if not null)
CREATE UNIQUE INDEX IF NOT EXISTS idx_family_members_username_unique
ON public.family_members (LOWER(username))
WHERE username IS NOT NULL;

-- Create constraint for valid username format (3-30 chars, alphanumeric and underscore)
ALTER TABLE public.family_members
DROP CONSTRAINT IF EXISTS chk_family_members_username_format;

ALTER TABLE public.family_members
ADD CONSTRAINT chk_family_members_username_format
CHECK (username IS NULL OR username ~ '^[a-zA-Z0-9_]{3,30}$');
