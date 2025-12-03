-- Add cover_image_id column to profiles table
-- This migration adds support for profile cover images

-- Add cover_image_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'profiles' 
    AND column_name = 'cover_image_id'
  ) THEN
    ALTER TABLE profiles ADD COLUMN cover_image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_profiles_cover_image_id ON profiles(cover_image_id);
  END IF;
END $$;

