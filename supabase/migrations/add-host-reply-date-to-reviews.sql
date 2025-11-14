-- Add Host Reply Date Column to Reviews Migration
-- This migration adds a host_reply_date column to the reviews table
-- Tracks when the host reply was added or updated

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ADD HOST REPLY DATE COLUMN TO REVIEWS TABLE
-- ============================================================================

-- Add host_reply_date column to reviews table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'host_reply_date'
  ) THEN
    ALTER TABLE reviews ADD COLUMN host_reply_date TIMESTAMP WITH TIME ZONE;
    COMMENT ON COLUMN reviews.host_reply_date IS 'Timestamp when the host reply was added or last updated';
    
    -- Create index for better query performance
    CREATE INDEX IF NOT EXISTS idx_reviews_host_reply_date ON reviews(host_reply_date);
  END IF;
END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Host reply date column migration completed successfully!';
END $$;

