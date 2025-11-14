-- Cleanup Orphaned Data Migration
-- This migration removes orphaned records from tables after user cleanup
-- Removes records that reference deleted users or missing parent records

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CLEANUP ORPHANED RECORDS
-- ============================================================================

-- Delete services without valid hosts
DELETE FROM services
WHERE host_id IS NOT NULL 
AND host_id NOT IN (SELECT id FROM hosts);

-- Delete services without valid categories
DELETE FROM services
WHERE category_id IS NOT NULL 
AND category_id NOT IN (SELECT id FROM categories);

-- Delete service packages without valid services
DELETE FROM service_packages
WHERE service_id NOT IN (SELECT id FROM services);

-- Delete service packages without valid images (if image_id is set but image doesn't exist)
DELETE FROM service_packages
WHERE image_id IS NOT NULL 
AND image_id NOT IN (SELECT id FROM images);

-- Delete portfolio images without valid services
DELETE FROM service_portfolio_images
WHERE service_id NOT IN (SELECT id FROM services);

-- Delete portfolio images without valid images
DELETE FROM service_portfolio_images
WHERE image_id NOT IN (SELECT id FROM images);

-- Delete qualifications without valid hosts
DELETE FROM qualifications
WHERE host_id NOT IN (SELECT id FROM hosts);

-- Delete reviews without valid services
DELETE FROM reviews
WHERE service_id NOT IN (SELECT id FROM services);

-- Delete reviews without valid users (if user_id is set but user doesn't exist)
DELETE FROM reviews
WHERE user_id IS NOT NULL 
AND user_id NOT IN (SELECT id FROM public.users);

-- Delete reviews without valid author avatar images (if author_avatar_image_id is set but image doesn't exist)
DELETE FROM reviews
WHERE author_avatar_image_id IS NOT NULL 
AND author_avatar_image_id NOT IN (SELECT id FROM images);

-- Delete hosts without valid avatar images (if avatar_image_id is set but image doesn't exist)
-- Note: We'll update these instead of deleting
UPDATE hosts
SET avatar_image_id = NULL
WHERE avatar_image_id IS NOT NULL 
AND avatar_image_id NOT IN (SELECT id FROM images);

-- Delete categories without valid images (if image_id is set but image doesn't exist)
-- Note: We'll update these instead of deleting
UPDATE categories
SET image_id = NULL
WHERE image_id IS NOT NULL 
AND image_id NOT IN (SELECT id FROM images);

-- Delete services without valid images (if image_id is set but image doesn't exist)
-- Note: We'll update these instead of deleting
UPDATE services
SET image_id = NULL
WHERE image_id IS NOT NULL 
AND image_id NOT IN (SELECT id FROM images);

-- Delete profiles without valid users
DELETE FROM profiles
WHERE user_id NOT IN (SELECT id FROM public.users);

-- Delete profiles without valid avatar images (if avatar_image_id is set but image doesn't exist)
-- Note: We'll update these instead of deleting
UPDATE profiles
SET avatar_image_id = NULL
WHERE avatar_image_id IS NOT NULL 
AND avatar_image_id NOT IN (SELECT id FROM images);

-- ============================================================================
-- CLEANUP COMPLETE
-- ============================================================================

-- Log completion
DO $$
DECLARE
  service_count INTEGER;
  host_count INTEGER;
  review_count INTEGER;
  package_count INTEGER;
  qualification_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO service_count FROM services;
  SELECT COUNT(*) INTO host_count FROM hosts;
  SELECT COUNT(*) INTO review_count FROM reviews;
  SELECT COUNT(*) INTO package_count FROM service_packages;
  SELECT COUNT(*) INTO qualification_count FROM qualifications;
  
  RAISE NOTICE 'Orphaned data cleanup completed successfully!';
  RAISE NOTICE 'Services: %', service_count;
  RAISE NOTICE 'Hosts: %', host_count;
  RAISE NOTICE 'Reviews: %', review_count;
  RAISE NOTICE 'Packages: %', package_count;
  RAISE NOTICE 'Qualifications: %', qualification_count;
END $$;

