-- ============================================================================
-- MOVE USER FIELDS TO PROFILES TABLE
-- ============================================================================
-- This migration moves phone, location, and avatar_image_id from users table
-- to profiles table to better separate core user identity from profile data.
-- 
-- Migration steps:
-- 1. Add phone and location columns to profiles table
-- 2. Migrate existing data from users to profiles
-- 3. Create/update profiles for users that don't have one
-- 4. Update indexes
-- 5. Remove columns from users table (after verification period)
-- ============================================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 1: ADD COLUMNS TO PROFILES TABLE
-- ============================================================================

-- Add phone column to profiles if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name = 'phone'
  ) THEN
    ALTER TABLE profiles ADD COLUMN phone TEXT;
    RAISE NOTICE 'Added phone column to profiles table';
  ELSE
    RAISE NOTICE 'phone column already exists in profiles table';
  END IF;
END $$;

-- Add location column to profiles if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
    AND column_name = 'location'
  ) THEN
    ALTER TABLE profiles ADD COLUMN location TEXT;
    RAISE NOTICE 'Added location column to profiles table';
  ELSE
    RAISE NOTICE 'location column already exists in profiles table';
  END IF;
END $$;

-- Note: avatar_image_id already exists in profiles table from create-profiles-table-complete.sql

-- ============================================================================
-- STEP 2: CREATE INDEXES ON NEW COLUMNS
-- ============================================================================

-- Create index on profiles.phone for performance
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone);

-- Create index on profiles.location for performance
CREATE INDEX IF NOT EXISTS idx_profiles_location ON profiles(location);

-- ============================================================================
-- STEP 3: MIGRATE DATA FROM USERS TO PROFILES
-- ============================================================================

-- For users that already have a profile, update the profile with user data
DO $$
DECLARE
  updated_count INTEGER;
BEGIN
  -- Update existing profiles with data from users table
  UPDATE profiles p
  SET 
    phone = COALESCE(p.phone, u.phone),
    location = COALESCE(p.location, u.location),
    avatar_image_id = COALESCE(p.avatar_image_id, u.avatar_image_id)
  FROM users u
  WHERE p.user_id = u.id
    AND (
      (u.phone IS NOT NULL AND p.phone IS NULL) OR
      (u.location IS NOT NULL AND p.location IS NULL) OR
      (u.avatar_image_id IS NOT NULL AND p.avatar_image_id IS NULL)
    );
  
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RAISE NOTICE 'Updated % existing profiles with user data', updated_count;
END $$;

-- For users that don't have a profile yet, create one with their data
DO $$
DECLARE
  created_count INTEGER;
BEGIN
  INSERT INTO profiles (user_id, phone, location, avatar_image_id)
  SELECT 
    u.id,
    u.phone,
    u.location,
    u.avatar_image_id
  FROM users u
  WHERE NOT EXISTS (
    SELECT 1 FROM profiles p WHERE p.user_id = u.id
  )
  AND (
    u.phone IS NOT NULL OR
    u.location IS NOT NULL OR
    u.avatar_image_id IS NOT NULL
  );
  
  GET DIAGNOSTICS created_count = ROW_COUNT;
  RAISE NOTICE 'Created % new profiles for users with phone/location/avatar', created_count;
END $$;

-- ============================================================================
-- STEP 4: VERIFICATION
-- ============================================================================

DO $$
DECLARE
  users_with_phone INTEGER;
  users_with_location INTEGER;
  users_with_avatar INTEGER;
  profiles_with_phone INTEGER;
  profiles_with_location INTEGER;
  profiles_with_avatar INTEGER;
BEGIN
  -- Count users with these fields
  SELECT COUNT(*) INTO users_with_phone FROM users WHERE phone IS NOT NULL;
  SELECT COUNT(*) INTO users_with_location FROM users WHERE location IS NOT NULL;
  SELECT COUNT(*) INTO users_with_avatar FROM users WHERE avatar_image_id IS NOT NULL;
  
  -- Count profiles with these fields
  SELECT COUNT(*) INTO profiles_with_phone FROM profiles WHERE phone IS NOT NULL;
  SELECT COUNT(*) INTO profiles_with_location FROM profiles WHERE location IS NOT NULL;
  SELECT COUNT(*) INTO profiles_with_avatar FROM profiles WHERE avatar_image_id IS NOT NULL;
  
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'MIGRATION VERIFICATION';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Users with phone: %', users_with_phone;
  RAISE NOTICE 'Profiles with phone: %', profiles_with_phone;
  RAISE NOTICE 'Users with location: %', users_with_location;
  RAISE NOTICE 'Profiles with location: %', profiles_with_location;
  RAISE NOTICE 'Users with avatar_image_id: %', users_with_avatar;
  RAISE NOTICE 'Profiles with avatar_image_id: %', profiles_with_avatar;
  RAISE NOTICE '============================================================================';
  
  IF profiles_with_phone >= users_with_phone AND 
     profiles_with_location >= users_with_location AND
     profiles_with_avatar >= users_with_avatar THEN
    RAISE NOTICE '✅ Migration successful - all data migrated to profiles';
  ELSE
    RAISE WARNING '⚠️  Some data may not have been migrated. Please verify.';
  END IF;
END $$;

-- ============================================================================
-- STEP 5: REMOVE COLUMNS FROM USERS TABLE
-- ============================================================================
-- NOTE: This step is commented out initially for safety.
-- Uncomment after verifying the migration is successful and updating all code references.
-- ============================================================================

-- Remove phone column from users table
-- DO $$
-- BEGIN
--   IF EXISTS (
--     SELECT 1 FROM information_schema.columns
--     WHERE table_schema = 'public'
--     AND table_name = 'users'
--     AND column_name = 'phone'
--   ) THEN
--     ALTER TABLE users DROP COLUMN phone;
--     RAISE NOTICE 'Removed phone column from users table';
--   END IF;
-- END $$;

-- Remove location column from users table
-- DO $$
-- BEGIN
--   IF EXISTS (
--     SELECT 1 FROM information_schema.columns
--     WHERE table_schema = 'public'
--     AND table_name = 'users'
--     AND column_name = 'location'
--   ) THEN
--     -- Drop index first if it exists
--     DROP INDEX IF EXISTS idx_users_location;
--     ALTER TABLE users DROP COLUMN location;
--     RAISE NOTICE 'Removed location column from users table';
--   END IF;
-- END $$;

-- Remove avatar_image_id column from users table (if it exists)
-- DO $$
-- BEGIN
--   IF EXISTS (
--     SELECT 1 FROM information_schema.columns
--     WHERE table_schema = 'public'
--     AND table_name = 'users'
--     AND column_name = 'avatar_image_id'
--   ) THEN
--     -- Drop index first if it exists
--     DROP INDEX IF EXISTS idx_users_avatar_image_id;
--     ALTER TABLE users DROP COLUMN avatar_image_id;
--     RAISE NOTICE 'Removed avatar_image_id column from users table';
--   END IF;
-- END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'User fields migration to profiles completed!';
  RAISE NOTICE '============================================================================';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Update all code references to use profile.phone/location/avatar_image_id';
  RAISE NOTICE '2. Test the application thoroughly';
  RAISE NOTICE '3. Uncomment STEP 5 in this migration to remove columns from users table';
  RAISE NOTICE '4. Wait 10-30 seconds for PostgREST cache refresh';
  RAISE NOTICE '============================================================================';
END $$;

