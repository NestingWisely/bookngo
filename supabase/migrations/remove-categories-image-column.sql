-- ============================================================================
-- REMOVE LEGACY IMAGE COLUMN FROM CATEGORIES TABLE
-- ============================================================================
-- This migration removes the legacy 'image' TEXT column from categories table.
-- All image data should now be stored in the 'images' table, referenced via 'image_id'.

-- Drop the legacy image column from categories table
ALTER TABLE categories DROP COLUMN IF EXISTS image;

-- Verify the column was dropped
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'categories' 
    AND column_name = 'image'
  ) THEN
    RAISE EXCEPTION 'Failed to drop image column from categories table';
  END IF;
END $$;

