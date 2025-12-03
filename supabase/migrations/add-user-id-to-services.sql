-- Migration: Add user_id column to services table for user ownership
-- This allows service providers to login and edit their listings

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE services 
    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
    
    RAISE NOTICE 'user_id column added to services table';
  ELSE
    RAISE NOTICE 'user_id column already exists in services table';
  END IF;
END $$;

-- Refresh PostgREST schema cache so the column is immediately available
-- This is critical for the fix script to work
NOTIFY pgrst, 'reload schema';

