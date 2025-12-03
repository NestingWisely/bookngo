-- ============================================================================
-- AUTO-CREATE PROFILE FOR USERS MIGRATION
-- ============================================================================
-- This migration ensures that every user in public.users automatically
-- gets a profile record created. This enables profile pages for all users.
-- 
-- Based on enterprise-grade best practices:
-- - Uses SECURITY DEFINER for proper permissions
-- - Handles conflicts gracefully
-- - Includes backfill for existing users
-- ============================================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- HANDLE NEW USER PROFILE FUNCTION
-- ============================================================================
-- Function that automatically creates a public.profiles record when 
-- a new user is created in public.users
-- This ensures every user has a profile page accessible at /users/[id]

CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  -- Create a profile for the new user
  -- Only user_id is required, all other fields are optional
  INSERT INTO public.profiles (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING; -- Prevent errors if profile already exists
  
  RETURN NEW;
END;
$$;

-- ============================================================================
-- CREATE TRIGGER
-- ============================================================================
-- Trigger that fires AFTER INSERT on public.users
-- This ensures every new user gets a profile automatically

DROP TRIGGER IF EXISTS on_user_created_create_profile ON public.users;

CREATE TRIGGER on_user_created_create_profile
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_profile();

-- ============================================================================
-- BACKFILL EXISTING USERS FUNCTION
-- ============================================================================
-- Function to backfill profiles for existing users
-- Uses SECURITY DEFINER to bypass RLS policies

CREATE OR REPLACE FUNCTION public.backfill_user_profiles()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  inserted_count INTEGER;
BEGIN
  -- Create profiles for existing users who don't have one yet
  INSERT INTO public.profiles (user_id)
  SELECT u.id
  FROM public.users u
  LEFT JOIN public.profiles p ON u.id = p.user_id
  WHERE p.id IS NULL
  ON CONFLICT (user_id) DO NOTHING;
  
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  RETURN inserted_count;
END;
$$;

-- ============================================================================
-- BACKFILL EXISTING USERS
-- ============================================================================
-- Execute the backfill function to create profiles for existing users
-- This ensures all existing users have profile pages

SELECT public.backfill_user_profiles() AS profiles_created;

-- ============================================================================
-- VERIFICATION AND LOGGING
-- ============================================================================

-- Verify trigger creation
DO $$
DECLARE
  trigger_exists BOOLEAN;
  users_count INTEGER;
  profiles_count INTEGER;
  users_without_profiles INTEGER;
BEGIN
  -- Check if trigger exists
  SELECT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'on_user_created_create_profile'
    AND tgrelid = 'public.users'::regclass
  ) INTO trigger_exists;
  
  -- Get counts
  SELECT COUNT(*) INTO users_count FROM public.users;
  SELECT COUNT(*) INTO profiles_count FROM public.profiles;
  SELECT COUNT(*) INTO users_without_profiles
  FROM public.users u
  LEFT JOIN public.profiles p ON u.id = p.user_id
  WHERE p.id IS NULL;
  
  IF trigger_exists THEN
    RAISE NOTICE '✅ Trigger created successfully';
  ELSE
    RAISE WARNING '⚠️  Trigger may not have been created';
  END IF;
  
  RAISE NOTICE '📊 Statistics:';
  RAISE NOTICE '   Total users: %', users_count;
  RAISE NOTICE '   Total profiles: %', profiles_count;
  RAISE NOTICE '   Users without profiles: %', users_without_profiles;
  
  IF users_without_profiles > 0 THEN
    RAISE WARNING '⚠️  Some users still do not have profiles';
  ELSE
    RAISE NOTICE '✅ All users have profiles';
  END IF;
END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Auto-create profile migration completed successfully!';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Every user in public.users will now automatically get a profile.';
  RAISE NOTICE 'Profile pages are accessible at /users/[user_id]';
  RAISE NOTICE '============================================================================';
END $$;

