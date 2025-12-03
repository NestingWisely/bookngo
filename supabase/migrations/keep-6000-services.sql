-- Keep Only 6000 Services
-- This script deletes all services except the first 6000 (ordered by id)

BEGIN;

-- Show before counts
DO $$
DECLARE
  total_before BIGINT;
BEGIN
  SELECT COUNT(*) INTO total_before FROM public.services;
  RAISE NOTICE 'BEFORE: Total services: %', total_before;
END $$;

-- Delete services keeping only the first 6000 (ordered by id)
DELETE FROM public.services
WHERE id NOT IN (
  SELECT id
  FROM (
    SELECT 
      id,
      ROW_NUMBER() OVER (ORDER BY id) as rn
    FROM public.services
  ) ranked
  WHERE rn <= 6000
);

-- Show after counts
DO $$
DECLARE
  total_after BIGINT;
BEGIN
  SELECT COUNT(*) INTO total_after FROM public.services;
  RAISE NOTICE 'AFTER: Total services: %', total_after;
END $$;

-- Uncomment the line below to rollback if you want to test first:
-- ROLLBACK;

COMMIT;

