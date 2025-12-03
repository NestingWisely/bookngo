-- ============================================================================
-- CREATE PROFILES TABLE - Complete Migration
-- ============================================================================
-- This migration creates the profiles table with all required columns,
-- indexes, RLS policies, and triggers for full CRUD support.
-- 
-- Based on: refactor-users-images.sql patterns
-- Includes: cover_image_id support from the start
-- ============================================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- PROFILES TABLE
-- ============================================================================

-- Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  avatar_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  cover_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  bio TEXT,
  role TEXT,
  profile_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Create indexes on profiles table for performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_avatar_image_id ON profiles(avatar_image_id);
CREATE INDEX IF NOT EXISTS idx_profiles_cover_image_id ON profiles(cover_image_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on profiles table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access on profiles
DROP POLICY IF EXISTS "Allow public read access on profiles" ON profiles;
CREATE POLICY "Allow public read access on profiles" ON profiles
  FOR SELECT USING (true);

-- Policy: Allow authenticated users to insert their own profile
DROP POLICY IF EXISTS "Allow users to insert own profile" ON profiles;
CREATE POLICY "Allow users to insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Policy: Allow users to update their own profile
DROP POLICY IF EXISTS "Allow users to update own profile" ON profiles;
CREATE POLICY "Allow users to update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Policy: Allow users to delete their own profile
DROP POLICY IF EXISTS "Allow users to delete own profile" ON profiles;
CREATE POLICY "Allow users to delete own profile" ON profiles
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT TIMESTAMP
-- ============================================================================

-- Ensure update_updated_at_column function exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for profiles updated_at timestamp
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at 
  BEFORE UPDATE ON profiles
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VERIFICATION AND LOGGING
-- ============================================================================

-- Verify table creation and log results
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
  ) THEN
    RAISE NOTICE '✅ Profiles table created successfully';
    
    -- Check columns
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name = 'cover_image_id'
    ) THEN
      RAISE NOTICE '✅ cover_image_id column exists';
    ELSE
      RAISE WARNING '⚠️  cover_image_id column missing - may need to add manually';
    END IF;
    
    -- Check RLS
    IF EXISTS (
      SELECT 1 FROM pg_tables
      WHERE schemaname = 'public'
      AND tablename = 'profiles'
      AND rowsecurity = true
    ) THEN
      RAISE NOTICE '✅ RLS enabled on profiles table';
    ELSE
      RAISE WARNING '⚠️  RLS not enabled on profiles table';
    END IF;
  ELSE
    RAISE EXCEPTION '❌ Profiles table creation failed';
  END IF;
END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Profiles table migration completed successfully!';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Wait 10-30 seconds for PostgREST schema cache to refresh';
  RAISE NOTICE '2. Verify table exists in Supabase Dashboard';
  RAISE NOTICE '3. Test API endpoints to confirm table is accessible';
  RAISE NOTICE '============================================================================';
END $$;

