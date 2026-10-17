-- Supabase Storage RLS Policies Migration
-- Bucket: family-health-files (PRIVATE)
-- Purpose: Restrict object access to authenticated user folders: reports/{auth.uid()}/{memberId}/...

-- 1. Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 2. Drop conflicting policies if any exist
DROP POLICY IF EXISTS "Authenticated users can upload objects to their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can read objects from their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update objects in their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete objects from their own folder" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated uploads for owned family members" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated reads for owned family members" ON storage.objects;

-- 3. INSERT Policy (Upload into user's own folder or owned member path)
CREATE POLICY "Authenticated users can upload objects to their own folder"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'family-health-files'
  AND (
    (storage.foldername(name))[2] = (auth.uid())::text
    OR
    ((storage.foldername(name))[2])::uuid IN (
      SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
  )
);

-- 4. SELECT Policy (Read objects from user's own folder or owned member path)
CREATE POLICY "Authenticated users can read objects from their own folder"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'family-health-files'
  AND (
    (storage.foldername(name))[2] = (auth.uid())::text
    OR owner = auth.uid()
    OR
    ((storage.foldername(name))[2])::uuid IN (
      SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
  )
);

-- 5. UPDATE Policy
CREATE POLICY "Authenticated users can update objects in their own folder"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'family-health-files'
  AND (
    (storage.foldername(name))[2] = (auth.uid())::text
    OR
    ((storage.foldername(name))[2])::uuid IN (
      SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
  )
)
WITH CHECK (
  bucket_id = 'family-health-files'
  AND (
    (storage.foldername(name))[2] = (auth.uid())::text
    OR
    ((storage.foldername(name))[2])::uuid IN (
      SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
  )
);

-- 6. DELETE Policy
CREATE POLICY "Authenticated users can delete objects from their own folder"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'family-health-files'
  AND (
    (storage.foldername(name))[2] = (auth.uid())::text
    OR owner = auth.uid()
    OR
    ((storage.foldername(name))[2])::uuid IN (
      SELECT id FROM public.family_members WHERE user_id = auth.uid()
    )
  )
);
