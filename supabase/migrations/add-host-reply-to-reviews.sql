-- Add Host Reply Column to Reviews Migration
-- This migration adds a host_reply column to the reviews table
-- Allows hosts to respond to reviews

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ADD HOST REPLY COLUMN TO REVIEWS TABLE
-- ============================================================================

-- Add host_reply column to reviews table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'host_reply'
  ) THEN
    ALTER TABLE reviews ADD COLUMN host_reply TEXT;
    COMMENT ON COLUMN reviews.host_reply IS 'Host response to the review';
  END IF;
END $$;

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Host reply column migration completed successfully!';
END $$;

