-- Refactor Users and Images Migration
-- This migration creates images, users, and profiles tables
-- And refactors all existing tables to use image_id foreign keys
-- Replaces customers table with users table linked to auth.users

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- IMAGES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  url TEXT NOT NULL,
  alt_text TEXT,
  width INTEGER,
  height INTEGER,
  size_bytes INTEGER,
  mime_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes on images table
CREATE INDEX IF NOT EXISTS idx_images_url ON images(url);
CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at);

-- ============================================================================
-- USERS TABLE (linked to auth.users)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  location TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes on users table
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_name ON users(first_name, last_name);
CREATE INDEX IF NOT EXISTS idx_users_location ON users(location);

-- ============================================================================
-- PROFILES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  avatar_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  bio TEXT,
  role TEXT,
  profile_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Create indexes on profiles table
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_avatar_image_id ON profiles(avatar_image_id);

-- ============================================================================
-- UPDATE CATEGORIES TABLE
-- ============================================================================

-- Add image_id column to categories table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'categories' 
    AND column_name = 'image_id'
  ) THEN
    ALTER TABLE categories ADD COLUMN image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_categories_image_id ON categories(image_id);
  END IF;
END $$;

-- Migrate existing image URLs to images table and update categories
DO $$
DECLARE
  category_record RECORD;
  image_record RECORD;
BEGIN
  FOR category_record IN SELECT id, image FROM categories WHERE image IS NOT NULL AND image_id IS NULL LOOP
    -- Check if image already exists
    SELECT id INTO image_record FROM images WHERE url = category_record.image LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Insert new image
      INSERT INTO images (url, alt_text) 
      VALUES (category_record.image, 'Category image for ' || category_record.id::text)
      RETURNING id INTO image_record;
    END IF;
    
    -- Update category with image_id
    UPDATE categories SET image_id = image_record.id WHERE id = category_record.id;
  END LOOP;
END $$;

-- Drop old image column after migration (commented out for safety - uncomment after verification)
-- ALTER TABLE categories DROP COLUMN IF EXISTS image;

-- ============================================================================
-- UPDATE SERVICES TABLE
-- ============================================================================

-- Add image_id column to services table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'image_id'
  ) THEN
    ALTER TABLE services ADD COLUMN image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_services_image_id ON services(image_id);
  END IF;
END $$;

-- Migrate existing image URLs to images table and update services
DO $$
DECLARE
  service_record RECORD;
  image_record RECORD;
BEGIN
  FOR service_record IN SELECT id, image FROM services WHERE image IS NOT NULL AND image_id IS NULL LOOP
    -- Check if image already exists
    SELECT id INTO image_record FROM images WHERE url = service_record.image LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Insert new image
      INSERT INTO images (url, alt_text) 
      VALUES (service_record.image, 'Service image for ' || service_record.id::text)
      RETURNING id INTO image_record;
    END IF;
    
    -- Update service with image_id
    UPDATE services SET image_id = image_record.id WHERE id = service_record.id;
  END LOOP;
END $$;

-- Create portfolio_images table to replace JSONB column
CREATE TABLE IF NOT EXISTS service_portfolio_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  image_id UUID NOT NULL REFERENCES images(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(service_id, image_id)
);

-- Create index on service_portfolio_images
CREATE INDEX IF NOT EXISTS idx_service_portfolio_images_service_id ON service_portfolio_images(service_id);
CREATE INDEX IF NOT EXISTS idx_service_portfolio_images_image_id ON service_portfolio_images(image_id);
CREATE INDEX IF NOT EXISTS idx_service_portfolio_images_display_order ON service_portfolio_images(display_order);

-- Migrate portfolio_images JSONB to service_portfolio_images table
DO $$
DECLARE
  service_record RECORD;
  image_url TEXT;
  image_record RECORD;
  display_order INTEGER;
  jsonb_element JSONB;
BEGIN
  FOR service_record IN SELECT id, portfolio_images FROM services WHERE portfolio_images IS NOT NULL AND jsonb_typeof(portfolio_images) = 'array' LOOP
    display_order := 0;
    FOR jsonb_element IN SELECT * FROM jsonb_array_elements(service_record.portfolio_images) LOOP
      -- Extract text from JSONB element
      image_url := jsonb_element::text;
      -- Remove quotes if present
      IF image_url LIKE '"%"' THEN
        image_url := substring(image_url from 2 for length(image_url) - 2);
      END IF;
      
      -- Skip if empty
      IF image_url IS NULL OR image_url = '' THEN
        CONTINUE;
      END IF;
      
      -- Check if image already exists
      SELECT id INTO image_record FROM images WHERE url = image_url LIMIT 1;
      
      IF image_record IS NULL THEN
        -- Insert new image
        INSERT INTO images (url, alt_text) 
        VALUES (image_url, 'Portfolio image for service ' || service_record.id::text)
        RETURNING id INTO image_record;
      END IF;
      
      -- Insert into service_portfolio_images
      INSERT INTO service_portfolio_images (service_id, image_id, display_order)
      VALUES (service_record.id, image_record.id, display_order)
      ON CONFLICT (service_id, image_id) DO NOTHING;
      
      display_order := display_order + 1;
    END LOOP;
  END LOOP;
END $$;

-- Drop old image column after migration (commented out for safety - uncomment after verification)
-- ALTER TABLE services DROP COLUMN IF EXISTS image;
-- ALTER TABLE services DROP COLUMN IF EXISTS portfolio_images;

-- ============================================================================
-- UPDATE HOSTS TABLE
-- ============================================================================

-- Add avatar_image_id column to hosts table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'hosts' 
    AND column_name = 'avatar_image_id'
  ) THEN
    ALTER TABLE hosts ADD COLUMN avatar_image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_hosts_avatar_image_id ON hosts(avatar_image_id);
  END IF;
END $$;

-- Migrate existing avatar URLs to images table and update hosts
DO $$
DECLARE
  host_record RECORD;
  image_record RECORD;
BEGIN
  FOR host_record IN SELECT id, avatar FROM hosts WHERE avatar IS NOT NULL AND avatar_image_id IS NULL LOOP
    -- Check if image already exists
    SELECT id INTO image_record FROM images WHERE url = host_record.avatar LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Insert new image
      INSERT INTO images (url, alt_text) 
      VALUES (host_record.avatar, 'Host avatar for ' || host_record.id::text)
      RETURNING id INTO image_record;
    END IF;
    
    -- Update host with avatar_image_id
    UPDATE hosts SET avatar_image_id = image_record.id WHERE id = host_record.id;
  END LOOP;
END $$;

-- Drop old avatar column after migration (commented out for safety - uncomment after verification)
-- ALTER TABLE hosts DROP COLUMN IF EXISTS avatar;

-- ============================================================================
-- UPDATE SERVICE_PACKAGES TABLE
-- ============================================================================

-- Add image_id column to service_packages table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'service_packages' 
    AND column_name = 'image_id'
  ) THEN
    ALTER TABLE service_packages ADD COLUMN image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_service_packages_image_id ON service_packages(image_id);
  END IF;
END $$;

-- Migrate existing image URLs to images table and update service_packages
DO $$
DECLARE
  package_record RECORD;
  image_record RECORD;
BEGIN
  FOR package_record IN SELECT id, image FROM service_packages WHERE image IS NOT NULL AND image_id IS NULL LOOP
    -- Check if image already exists
    SELECT id INTO image_record FROM images WHERE url = package_record.image LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Insert new image
      INSERT INTO images (url, alt_text) 
      VALUES (package_record.image, 'Service package image for ' || package_record.id::text)
      RETURNING id INTO image_record;
    END IF;
    
    -- Update package with image_id
    UPDATE service_packages SET image_id = image_record.id WHERE id = package_record.id;
  END LOOP;
END $$;

-- Drop old image column after migration (commented out for safety - uncomment after verification)
-- ALTER TABLE service_packages DROP COLUMN IF EXISTS image;

-- ============================================================================
-- UPDATE REVIEWS TABLE
-- ============================================================================

-- Add author_avatar_image_id column to reviews table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'author_avatar_image_id'
  ) THEN
    ALTER TABLE reviews ADD COLUMN author_avatar_image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_reviews_author_avatar_image_id ON reviews(author_avatar_image_id);
  END IF;
END $$;

-- Migrate existing author_avatar URLs to images table and update reviews
DO $$
DECLARE
  review_record RECORD;
  image_record RECORD;
BEGIN
  FOR review_record IN SELECT id, author_avatar FROM reviews WHERE author_avatar IS NOT NULL AND author_avatar_image_id IS NULL LOOP
    -- Check if image already exists
    SELECT id INTO image_record FROM images WHERE url = review_record.author_avatar LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Insert new image
      INSERT INTO images (url, alt_text) 
      VALUES (review_record.author_avatar, 'Review author avatar for ' || review_record.id::text)
      RETURNING id INTO image_record;
    END IF;
    
    -- Update review with author_avatar_image_id
    UPDATE reviews SET author_avatar_image_id = image_record.id WHERE id = review_record.id;
  END LOOP;
END $$;

-- Drop old author_avatar column after migration (commented out for safety - uncomment after verification)
-- ALTER TABLE reviews DROP COLUMN IF EXISTS author_avatar;

-- ============================================================================
-- UPDATE REVIEWS TABLE TO USE USER_ID
-- ============================================================================

-- Add user_id column to reviews table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE reviews ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews(user_id);
  END IF;
END $$;

-- Note: Migration of customer_id to user_id will be handled in the seed script
-- This is because creating auth.users requires the Supabase Admin API
-- The seed script will:
-- 1. Create auth.users for each customer
-- 2. Create public.users records linked to auth.users.id
-- 3. Create profiles for each user
-- 4. Update reviews to use user_id instead of customer_id

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE images ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_portfolio_images ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access on images
DROP POLICY IF EXISTS "Allow public read access on images" ON images;
CREATE POLICY "Allow public read access on images" ON images
  FOR SELECT USING (true);

-- Create policies for authenticated users to insert images
DROP POLICY IF EXISTS "Allow authenticated users to insert images" ON images;
CREATE POLICY "Allow authenticated users to insert images" ON images
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create policies for authenticated users to update images
DROP POLICY IF EXISTS "Allow authenticated users to update images" ON images;
CREATE POLICY "Allow authenticated users to update images" ON images
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Create policies for public read access on users
DROP POLICY IF EXISTS "Allow public read access on users" ON users;
CREATE POLICY "Allow public read access on users" ON users
  FOR SELECT USING (true);

-- Create policies for users to update their own record
DROP POLICY IF EXISTS "Allow users to update own record" ON users;
CREATE POLICY "Allow users to update own record" ON users
  FOR UPDATE USING (auth.uid() = id);

-- Create policies for public read access on profiles
DROP POLICY IF EXISTS "Allow public read access on profiles" ON profiles;
CREATE POLICY "Allow public read access on profiles" ON profiles
  FOR SELECT USING (true);

-- Create policies for users to update their own profile
DROP POLICY IF EXISTS "Allow users to update own profile" ON profiles;
CREATE POLICY "Allow users to update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Create policies for public read access on service_portfolio_images
DROP POLICY IF EXISTS "Allow public read access on service_portfolio_images" ON service_portfolio_images;
CREATE POLICY "Allow public read access on service_portfolio_images" ON service_portfolio_images
  FOR SELECT USING (true);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT TIMESTAMP
-- ============================================================================

-- Create trigger for images updated_at timestamp
DROP TRIGGER IF EXISTS update_images_updated_at ON images;
CREATE TRIGGER update_images_updated_at BEFORE UPDATE ON images
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for users updated_at timestamp
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for profiles updated_at timestamp
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Users and Images refactoring migration completed successfully!';
END $$;

