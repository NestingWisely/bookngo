-- Delete the reviews table completely
-- WARNING: This will permanently delete all review data and the table structure

BEGIN;

-- Delete all reviews first (in case there are foreign key constraints)
DELETE FROM public.reviews;

-- Drop the table and all dependent objects
DROP TABLE IF EXISTS public.reviews CASCADE;

COMMIT;

