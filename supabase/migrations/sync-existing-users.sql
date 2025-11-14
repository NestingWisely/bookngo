-- Sync Existing Users Migration
-- This migration backfills public.users for existing auth.users that don't have public.users records
-- Run this after adding the auth trigger to sync existing users

-- ============================================================================
-- SYNC EXISTING USERS
-- ============================================================================
-- Insert public.users records for auth.users that don't have them yet

INSERT INTO public.users (id, first_name, last_name, email, phone, location)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data ->> 'first_name', split_part(au.email, '.', 1)) as first_name,
  COALESCE(au.raw_user_meta_data ->> 'last_name', 
    CASE 
      WHEN position('.' in split_part(au.email, '@', 1)) > 0 
      THEN split_part(split_part(au.email, '@', 1), '.', -1)
      ELSE 'User'
    END
  ) as last_name,
  au.email,
  au.raw_user_meta_data ->> 'phone' as phone,
  au.raw_user_meta_data ->> 'location' as location
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL
ON CONFLICT (id) DO NOTHING; -- Prevent errors if user already exists

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
DECLARE
  synced_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO synced_count
  FROM public.users;
  
  RAISE NOTICE 'Existing users sync completed successfully!';
  RAISE NOTICE 'Total public.users records: %', synced_count;
END $$;

