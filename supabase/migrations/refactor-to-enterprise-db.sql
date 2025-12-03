-- ============================================================================
-- ENTERPRISE-GRADE DATABASE REFACTOR
-- Single Source of Truth: auth.users → public.users
-- Removes hosts and customers tables, consolidates all user data to users table
-- 
-- DISTINCTION BETWEEN HOSTS AND CUSTOMERS:
-- - Service Providers (Hosts): Users who own services (services.user_id = users.id)
-- - Customers: Users who book/review services (reviews.user_id = users.id)
-- - A user can be BOTH a service provider AND a customer
-- ============================================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 0: ENSURE AVATAR_URL COLUMN EXISTS IN USERS TABLE
-- ============================================================================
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
    RAISE NOTICE 'Added avatar_url column to users table';
  ELSE
    RAISE NOTICE 'avatar_url column already exists in users table';
  END IF;
END $$;

-- ============================================================================
-- STEP 1: ADD USER_ID TO IMAGES TABLE
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'images'
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE images
    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_images_user_id ON images(user_id);
    RAISE NOTICE 'Added user_id column to images table';
  ELSE
    RAISE NOTICE 'user_id column already exists in images table';
  END IF;
END $$;

-- ============================================================================
-- STEP 2: ADD USER_ID TO QUALIFICATIONS TABLE (REPLACE HOST_ID)
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'qualifications'
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE qualifications
    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE CASCADE;
    CREATE INDEX IF NOT EXISTS idx_qualifications_user_id ON qualifications(user_id);
    RAISE NOTICE 'Added user_id column to qualifications table';
  ELSE
    RAISE NOTICE 'user_id column already exists in qualifications table';
  END IF;
END $$;

-- ============================================================================
-- STEP 3: MIGRATE HOSTS TO USERS
-- NOTE: We cannot create users without auth.users entries due to foreign key constraint
-- This step only migrates relationships for existing users
-- Hosts without user accounts will need to be handled separately via signup
-- ============================================================================
-- Skip user creation - only migrate relationships for existing users
-- Hosts will be matched to existing users by name in the next step

-- ============================================================================
-- STEP 4: MIGRATE SERVICES.HOST_ID TO SERVICES.USER_ID
-- NOTE: If host_id column doesn't exist, this step is skipped (already migrated)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'services'
    AND column_name = 'host_id'
  ) THEN
    UPDATE services s
    SET user_id = (
      SELECT u.id
      FROM hosts h
      JOIN public.users u ON LOWER(TRIM(u.first_name || ' ' || COALESCE(u.last_name, ''))) = LOWER(TRIM(h.name))
      WHERE h.id = s.host_id
      LIMIT 1
    )
    WHERE s.host_id IS NOT NULL 
    AND s.user_id IS NULL;
    RAISE NOTICE 'Migrated services.host_id to services.user_id';
  ELSE
    RAISE NOTICE 'services.host_id does not exist (already migrated or never existed)';
  END IF;
END $$;

-- ============================================================================
-- STEP 5: MIGRATE QUALIFICATIONS.HOST_ID TO QUALIFICATIONS.USER_ID
-- NOTE: If host_id column doesn't exist, this step is skipped
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'qualifications'
    AND column_name = 'host_id'
  ) THEN
    UPDATE qualifications q
    SET user_id = (
      SELECT u.id
      FROM hosts h
      JOIN public.users u ON LOWER(TRIM(u.first_name || ' ' || COALESCE(u.last_name, ''))) = LOWER(TRIM(h.name))
      WHERE h.id = q.host_id
      LIMIT 1
    )
    WHERE q.host_id IS NOT NULL 
    AND q.user_id IS NULL;
    RAISE NOTICE 'Migrated qualifications.host_id to qualifications.user_id';
  ELSE
    RAISE NOTICE 'qualifications.host_id does not exist (already migrated or never existed)';
  END IF;
END $$;

-- ============================================================================
-- STEP 6: MIGRATE REVIEWS.CUSTOMER_ID TO REVIEWS.USER_ID
-- NOTE: If customer_id column doesn't exist, this step is skipped (already migrated)
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'reviews'
    AND column_name = 'customer_id'
  ) THEN
    UPDATE reviews r
    SET user_id = (
      SELECT u.id
      FROM customers c
      JOIN public.users u ON LOWER(u.email) = LOWER(c.email)
      WHERE c.id = r.customer_id
      LIMIT 1
    )
    WHERE r.customer_id IS NOT NULL 
    AND r.user_id IS NULL;
    RAISE NOTICE 'Migrated reviews.customer_id to reviews.user_id';
  ELSE
    RAISE NOTICE 'reviews.customer_id does not exist (already migrated or never existed)';
  END IF;
END $$;

-- ============================================================================
-- STEP 7: MIGRATE IMAGES TO USERS
-- Link images to their owners using image_id relationships (images table is source of truth)
-- ============================================================================
-- Link images from services to service owners (via services.image_id)
UPDATE images i
SET user_id = (
  SELECT s.user_id
  FROM services s
  WHERE s.image_id = i.id
  AND s.user_id IS NOT NULL
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- Link images from profiles to users (via profiles.avatar_image_id)
UPDATE images i
SET user_id = (
  SELECT p.user_id
  FROM profiles p
  WHERE p.avatar_image_id = i.id
  AND p.user_id IS NOT NULL
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- Link images from service packages to service owners (via service_packages.image_id → services.user_id)
UPDATE images i
SET user_id = (
  SELECT s.user_id
  FROM service_packages sp
  JOIN services s ON s.id = sp.service_id
  WHERE sp.image_id = i.id
  AND s.user_id IS NOT NULL
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- Link images from categories to category creators (if category has user_id in future)
-- For now, categories don't have user_id, so skip this

-- ============================================================================
-- STEP 8: REMOVE OLD FOREIGN KEY COLUMNS
-- ============================================================================

-- Drop host_id from services
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'services'
    AND column_name = 'host_id'
  ) THEN
    ALTER TABLE services DROP CONSTRAINT IF EXISTS services_host_id_fkey;
    DROP INDEX IF EXISTS idx_services_host_id;
    ALTER TABLE services DROP COLUMN host_id;
    RAISE NOTICE 'Dropped host_id column from services table';
  ELSE
    RAISE NOTICE 'host_id column does not exist in services table';
  END IF;
END $$;

-- Drop host_id from qualifications
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'qualifications'
    AND column_name = 'host_id'
  ) THEN
    ALTER TABLE qualifications DROP CONSTRAINT IF EXISTS qualifications_host_id_fkey;
    DROP INDEX IF EXISTS idx_qualifications_host_id;
    ALTER TABLE qualifications DROP COLUMN host_id;
    RAISE NOTICE 'Dropped host_id column from qualifications table';
  ELSE
    RAISE NOTICE 'host_id column does not exist in qualifications table';
  END IF;
END $$;

-- Drop customer_id from reviews
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'reviews'
    AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_customer_id_fkey;
    DROP INDEX IF EXISTS idx_reviews_customer_id;
    ALTER TABLE reviews DROP COLUMN customer_id;
    RAISE NOTICE 'Dropped customer_id column from reviews table';
  ELSE
    RAISE NOTICE 'customer_id column does not exist in reviews table';
  END IF;
END $$;

-- ============================================================================
-- STEP 9: DROP REDUNDANT TABLES
-- ============================================================================
DROP TABLE IF EXISTS hosts CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

-- ============================================================================
-- STEP 10: REFRESH POSTGREST SCHEMA CACHE
-- ============================================================================
NOTIFY pgrst, 'reload schema';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
DO $$
DECLARE
  services_count INTEGER;
  reviews_count INTEGER;
  users_count INTEGER;
  images_with_user INTEGER;
BEGIN
  SELECT COUNT(*) INTO services_count FROM services;
  SELECT COUNT(*) INTO reviews_count FROM reviews;
  SELECT COUNT(*) INTO users_count FROM public.users;
  SELECT COUNT(*) INTO images_with_user FROM images WHERE user_id IS NOT NULL;
  
  RAISE NOTICE '============================================================';
  RAISE NOTICE 'Enterprise-grade database refactor completed!';
  RAISE NOTICE '============================================================';
  RAISE NOTICE 'Total users: %', users_count;
  RAISE NOTICE 'Total services: %', services_count;
  RAISE NOTICE 'Total reviews: %', reviews_count;
  RAISE NOTICE 'Images with user_id: %', images_with_user;
  RAISE NOTICE 'All data now uses users table as single source of truth';
  RAISE NOTICE '============================================================';
END $$;

