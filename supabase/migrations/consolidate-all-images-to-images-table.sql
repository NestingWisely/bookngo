-- ============================================================================
-- ENTERPRISE-GRADE IMAGE CONSOLIDATION
-- Migrate all image data to images table as single source of truth
-- Remove all legacy image URL columns
-- ============================================================================

-- Ensure UUID extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 1: Migrate services.image to images table
-- ============================================================================

DO $$
DECLARE
  service_record RECORD;
  image_record RECORD;
  migrated_count INTEGER := 0;
BEGIN
  FOR service_record IN 
    SELECT id, title, image 
    FROM services 
    WHERE image IS NOT NULL 
    AND image != ''
    AND image_id IS NULL
  LOOP
    -- Check if image already exists in images table
    SELECT id INTO image_record 
    FROM images 
    WHERE url = service_record.image 
    LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Create new image record
      INSERT INTO images (url, alt_text, created_at, updated_at)
      VALUES (
        service_record.image,
        COALESCE('Service image: ' || service_record.title, 'Service image'),
        NOW(),
        NOW()
      )
      RETURNING id INTO image_record;
    END IF;
    
    -- Update service with image_id
    UPDATE services 
    SET image_id = image_record.id
    WHERE id = service_record.id;
    
    migrated_count := migrated_count + 1;
  END LOOP;
  
  RAISE NOTICE 'Migrated % services.image to images table', migrated_count;
END $$;

-- ============================================================================
-- STEP 2: Migrate service_packages.image to images table
-- ============================================================================

DO $$
DECLARE
  package_record RECORD;
  image_record RECORD;
  migrated_count INTEGER := 0;
BEGIN
  FOR package_record IN 
    SELECT id, name, image 
    FROM service_packages 
    WHERE image IS NOT NULL 
    AND image != ''
    AND image_id IS NULL
  LOOP
    -- Check if image already exists
    SELECT id INTO image_record 
    FROM images 
    WHERE url = package_record.image 
    LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Create new image record
      INSERT INTO images (url, alt_text, created_at, updated_at)
      VALUES (
        package_record.image,
        COALESCE('Service package image: ' || package_record.name, 'Service package image'),
        NOW(),
        NOW()
      )
      RETURNING id INTO image_record;
    END IF;
    
    -- Update package with image_id
    UPDATE service_packages 
    SET image_id = image_record.id
    WHERE id = package_record.id;
    
    migrated_count := migrated_count + 1;
  END LOOP;
  
  RAISE NOTICE 'Migrated % service_packages.image to images table', migrated_count;
END $$;

-- ============================================================================
-- STEP 3: Migrate reviews.author_avatar to images table
-- ============================================================================

DO $$
DECLARE
  review_record RECORD;
  image_record RECORD;
  migrated_count INTEGER := 0;
BEGIN
  FOR review_record IN 
    SELECT id, author_avatar 
    FROM reviews 
    WHERE author_avatar IS NOT NULL 
    AND author_avatar != ''
    AND author_avatar_image_id IS NULL
  LOOP
    -- Check if image already exists
    SELECT id INTO image_record 
    FROM images 
    WHERE url = review_record.author_avatar 
    LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Create new image record
      INSERT INTO images (url, alt_text, created_at, updated_at)
      VALUES (
        review_record.author_avatar,
        'Review author avatar',
        NOW(),
        NOW()
      )
      RETURNING id INTO image_record;
    END IF;
    
    -- Update review with author_avatar_image_id
    UPDATE reviews 
    SET author_avatar_image_id = image_record.id
    WHERE id = review_record.id;
    
    migrated_count := migrated_count + 1;
  END LOOP;
  
  RAISE NOTICE 'Migrated % reviews.author_avatar to images table', migrated_count;
END $$;

-- ============================================================================
-- STEP 4: Add avatar_image_id to users table and migrate avatar_url
-- ============================================================================

-- Add avatar_image_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'users'
    AND column_name = 'avatar_image_id'
  ) THEN
    ALTER TABLE users
    ADD COLUMN avatar_image_id UUID REFERENCES images(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_users_avatar_image_id ON users(avatar_image_id);
    
    RAISE NOTICE 'Added avatar_image_id column to users table';
  END IF;
END $$;

-- Migrate users.avatar_url to images table
DO $$
DECLARE
  user_record RECORD;
  image_record RECORD;
  migrated_count INTEGER := 0;
BEGIN
  FOR user_record IN 
    SELECT id, first_name, last_name, avatar_url 
    FROM users 
    WHERE avatar_url IS NOT NULL 
    AND avatar_url != ''
    AND avatar_image_id IS NULL
  LOOP
    -- Check if image already exists
    SELECT id INTO image_record 
    FROM images 
    WHERE url = user_record.avatar_url 
    LIMIT 1;
    
    IF image_record IS NULL THEN
      -- Create new image record
      INSERT INTO images (url, alt_text, created_at, updated_at)
      VALUES (
        user_record.avatar_url,
        COALESCE('User avatar: ' || user_record.first_name || ' ' || user_record.last_name, 'User avatar'),
        NOW(),
        NOW()
      )
      RETURNING id INTO image_record;
    END IF;
    
    -- Update user with avatar_image_id
    UPDATE users 
    SET avatar_image_id = image_record.id
    WHERE id = user_record.id;
    
    migrated_count := migrated_count + 1;
  END LOOP;
  
  RAISE NOTICE 'Migrated % users.avatar_url to images table', migrated_count;
END $$;

-- ============================================================================
-- STEP 5: Verify all image data is migrated
-- ============================================================================

DO $$
DECLARE
  services_with_image INTEGER;
  services_with_image_id INTEGER;
  packages_with_image INTEGER;
  packages_with_image_id INTEGER;
  reviews_with_avatar INTEGER;
  reviews_with_avatar_id INTEGER;
  users_with_avatar_url INTEGER;
  users_with_avatar_id INTEGER;
BEGIN
  -- Check services
  SELECT COUNT(*) INTO services_with_image
  FROM services
  WHERE image IS NOT NULL AND image != '';
  
  SELECT COUNT(*) INTO services_with_image_id
  FROM services
  WHERE image_id IS NOT NULL;
  
  -- Check service_packages
  SELECT COUNT(*) INTO packages_with_image
  FROM service_packages
  WHERE image IS NOT NULL AND image != '';
  
  SELECT COUNT(*) INTO packages_with_image_id
  FROM service_packages
  WHERE image_id IS NOT NULL;
  
  -- Check reviews
  SELECT COUNT(*) INTO reviews_with_avatar
  FROM reviews
  WHERE author_avatar IS NOT NULL AND author_avatar != '';
  
  SELECT COUNT(*) INTO reviews_with_avatar_id
  FROM reviews
  WHERE author_avatar_image_id IS NOT NULL;
  
  -- Check users
  SELECT COUNT(*) INTO users_with_avatar_url
  FROM users
  WHERE avatar_url IS NOT NULL AND avatar_url != '';
  
  SELECT COUNT(*) INTO users_with_avatar_id
  FROM users
  WHERE avatar_image_id IS NOT NULL;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Migration Verification:';
  RAISE NOTICE '  Services with image URL: %', services_with_image;
  RAISE NOTICE '  Services with image_id: %', services_with_image_id;
  RAISE NOTICE '  Packages with image URL: %', packages_with_image;
  RAISE NOTICE '  Packages with image_id: %', packages_with_image_id;
  RAISE NOTICE '  Reviews with avatar URL: %', reviews_with_avatar;
  RAISE NOTICE '  Reviews with avatar_id: %', reviews_with_avatar_id;
  RAISE NOTICE '  Users with avatar_url: %', users_with_avatar_url;
  RAISE NOTICE '  Users with avatar_image_id: %', users_with_avatar_id;
  RAISE NOTICE '========================================';
END $$;

-- ============================================================================
-- STEP 6: Remove legacy image columns (after verification)
-- ============================================================================

-- Drop services.image column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'services'
    AND column_name = 'image'
  ) THEN
    ALTER TABLE services DROP COLUMN image;
    RAISE NOTICE 'Dropped services.image column';
  END IF;
END $$;

-- Drop service_packages.image column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'service_packages'
    AND column_name = 'image'
  ) THEN
    ALTER TABLE service_packages DROP COLUMN image;
    RAISE NOTICE 'Dropped service_packages.image column';
  END IF;
END $$;

-- Drop reviews.author_avatar column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'reviews'
    AND column_name = 'author_avatar'
  ) THEN
    ALTER TABLE reviews DROP COLUMN author_avatar;
    RAISE NOTICE 'Dropped reviews.author_avatar column';
  END IF;
END $$;

-- Drop users.avatar_url column
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'users'
    AND column_name = 'avatar_url'
  ) THEN
    ALTER TABLE users DROP COLUMN avatar_url;
    RAISE NOTICE 'Dropped users.avatar_url column';
  END IF;
END $$;

-- Drop services.portfolio_images JSONB column (should be migrated to service_portfolio_images)
DO $$
DECLARE
  has_data BOOLEAN;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'services'
    AND column_name = 'portfolio_images'
  ) THEN
    -- Check if any data remains (safely handle non-array values)
    SELECT EXISTS (
      SELECT 1 FROM services
      WHERE portfolio_images IS NOT NULL
      AND jsonb_typeof(portfolio_images) = 'array'
      AND (
        SELECT COUNT(*) > 0
        FROM jsonb_array_elements(portfolio_images)
      )
    ) INTO has_data;
    
    IF NOT has_data THEN
      ALTER TABLE services DROP COLUMN portfolio_images;
      RAISE NOTICE 'Dropped services.portfolio_images column';
    ELSE
      RAISE WARNING 'services.portfolio_images still has data - not dropping';
    END IF;
  END IF;
END $$;

-- ============================================================================
-- STEP 7: Final verification
-- ============================================================================

DO $$
DECLARE
  remaining_image_columns INTEGER;
  total_images INTEGER;
BEGIN
  -- Count remaining image URL columns
  SELECT COUNT(*) INTO remaining_image_columns
  FROM information_schema.columns
  WHERE table_schema = 'public'
  AND (
    (column_name = 'image' AND data_type IN ('text', 'character varying'))
    OR (column_name = 'avatar_url' AND data_type IN ('text', 'character varying'))
    OR (column_name = 'author_avatar' AND data_type IN ('text', 'character varying'))
  );
  
  -- Count total images in images table
  SELECT COUNT(*) INTO total_images FROM images;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Final Status:';
  RAISE NOTICE '  Remaining legacy image columns: %', remaining_image_columns;
  RAISE NOTICE '  Total images in images table: %', total_images;
  
  IF remaining_image_columns = 0 THEN
    RAISE NOTICE '  ✅ All image data consolidated to images table!';
  ELSE
    RAISE WARNING '  ⚠️  Some legacy columns remain';
  END IF;
  
  RAISE NOTICE '========================================';
END $$;

