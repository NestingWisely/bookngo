-- Trim Users to 5000 Migration
-- This migration keeps only the first 5000 users (ordered by created_at)
-- Deletes all other users and cascades to related tables

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- IDENTIFY USERS TO KEEP
-- ============================================================================
-- Create temporary table with users to keep (first 5000 by created_at)

CREATE TEMP TABLE users_to_keep AS
SELECT id 
FROM auth.users
ORDER BY created_at ASC
LIMIT 5000;

-- ============================================================================
-- DELETE USERS NOT IN KEEP LIST
-- ============================================================================
-- Delete auth.users not in keep list
-- CASCADE will automatically delete:
-- - public.users (via foreign key ON DELETE CASCADE)
-- - public.profiles (via foreign key ON DELETE CASCADE)
-- - Related data in other tables

DELETE FROM auth.users
WHERE id NOT IN (SELECT id FROM users_to_keep);

-- ============================================================================
-- CLEANUP COMPLETE
-- ============================================================================

-- Log completion
DO $$
DECLARE
  remaining_users INTEGER;
BEGIN
  SELECT COUNT(*) INTO remaining_users FROM auth.users;
  RAISE NOTICE 'User cleanup completed successfully!';
  RAISE NOTICE 'Remaining users: %', remaining_users;
END $$;

-- Drop temp table
DROP TABLE IF EXISTS users_to_keep;

