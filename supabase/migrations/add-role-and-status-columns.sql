-- Migration: Add role column to users table and status column to services table
-- This enables role-based access control and service status management

-- Add role column to users table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'role'
  ) THEN
    ALTER TABLE users 
    ADD COLUMN role TEXT CHECK (role IN ('admin', 'user', 'host')) DEFAULT 'user';
    
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    
    RAISE NOTICE 'role column added to users table';
  ELSE
    RAISE NOTICE 'role column already exists in users table';
  END IF;
END $$;

-- Add status column to services table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'status'
  ) THEN
    ALTER TABLE services 
    ADD COLUMN status TEXT CHECK (status IN ('draft', 'active', 'inactive')) DEFAULT 'active';
    
    CREATE INDEX IF NOT EXISTS idx_services_status ON services(status);
    
    RAISE NOTICE 'status column added to services table';
  ELSE
    RAISE NOTICE 'status column already exists in services table';
  END IF;
END $$;

-- Add avatar_url column to users table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'users' 
    AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE users 
    ADD COLUMN avatar_url TEXT;
    
    RAISE NOTICE 'avatar_url column added to users table';
  ELSE
    RAISE NOTICE 'avatar_url column already exists in users table';
  END IF;
END $$;

