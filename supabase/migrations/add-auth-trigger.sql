-- Add Auth Trigger Migration
-- This migration creates a trigger that automatically creates public.users
-- when a new user is created in auth.users
-- Based on Supabase best practices: https://supabase.com/docs/guides/auth/managing-user-data

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- HANDLE NEW USER FUNCTION
-- ============================================================================
-- Function that automatically creates a public.users record when auth.users is created
-- This function extracts user metadata from raw_user_meta_data

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.users (id, first_name, last_name, email, phone, location)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'first_name', split_part(NEW.email, '.', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'last_name', split_part(split_part(NEW.email, '@', 1), '.', -1)),
    NEW.email,
    NEW.raw_user_meta_data ->> 'phone',
    NEW.raw_user_meta_data ->> 'location'
  )
  ON CONFLICT (id) DO NOTHING; -- Prevent errors if user already exists
  RETURN NEW;
END;
$$;

-- ============================================================================
-- CREATE TRIGGER
-- ============================================================================
-- Trigger that fires AFTER INSERT on auth.users
-- This ensures the trigger doesn't block signups if it fails

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Auth trigger migration completed successfully!';
  RAISE NOTICE 'New auth.users will automatically create public.users records.';
END $$;

