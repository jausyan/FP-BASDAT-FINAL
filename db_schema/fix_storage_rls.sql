-- ========================================================
-- FIX FOR: Row-Level Security (RLS) Error in Storage
-- ========================================================

-- 1. Allow authenticated users to UPLOAD files to the 'bukti_pembayaran' bucket
CREATE POLICY "Allow authenticated uploads"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'bukti_pembayaran');

-- 2. Allow authenticated users to VIEW files in the 'bukti_pembayaran' bucket
-- (This is needed so users can see their own proof in the history)
CREATE POLICY "Allow authenticated select"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'bukti_pembayaran');

-- 3. (Optional) If you want the files to be publicly accessible via URL without authentication:
-- CREATE POLICY "Allow public select"
-- ON storage.objects
-- FOR SELECT
-- TO public
-- USING (bucket_id = 'bukti_pembayaran');
