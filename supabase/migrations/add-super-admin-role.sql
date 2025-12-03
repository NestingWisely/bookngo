-- Migration: Add 'super-admin' to allowed role values in users table
-- This enables super-admin role in addition to admin, user, and host

DO $$
BEGIN
  -- Drop the existing check constraint
  ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
  
  -- Add new constraint that includes 'super-admin'
  ALTER TABLE users 
  ADD CONSTRAINT users_role_check 
  CHECK (role IN ('admin', 'user', 'host', 'super-admin'));
  
  RAISE NOTICE 'Updated users_role_check constraint to include super-admin';
END $$;

