-- ============================================================================
-- REDISTRIBUTE REVIEWS AND FIX ORPHANED RECORDS
-- ============================================================================
-- This migration:
-- 1. Redistributes 979,561 reviews across all 19,651 services
-- 2. Redistributes reviews across all 11,314 users
-- 3. Distributes 19,651 services across 6,000 users
-- 4. Fixes orphaned images via reviews
-- 5. Fixes orphaned qualifications via services
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: REDISTRIBUTE REVIEWS ACROSS ALL SERVICES
-- ============================================================================
-- Spread 979,561 reviews across all 19,651 services evenly
-- Each service will get ~50 reviews

DO $$
DECLARE
  total_reviews INTEGER;
  total_services INTEGER;
  reviews_per_service INTEGER;
  service_index INTEGER := 0;
  review_record RECORD;
BEGIN
  -- Get counts
  SELECT COUNT(*) INTO total_reviews FROM reviews;
  SELECT COUNT(*) INTO total_services FROM services;
  
  -- Calculate reviews per service
  reviews_per_service := total_reviews / total_services;
  
  RAISE NOTICE 'Redistributing % reviews across % services (~% reviews per service)', 
    total_reviews, total_services, reviews_per_service;
  
  -- Create temporary table with service IDs ordered
  CREATE TEMP TABLE IF NOT EXISTS temp_services_ordered AS
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS service_num
  FROM services
  ORDER BY id;
  
  -- Update reviews with round-robin service assignment
  FOR review_record IN 
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
    FROM reviews
    ORDER BY id
  LOOP
    UPDATE reviews
    SET service_id = (
      SELECT id 
      FROM temp_services_ordered 
      WHERE service_num = (review_record.review_num % total_services)
      LIMIT 1
    )
    WHERE id = review_record.id;
  END LOOP;
  
  DROP TABLE IF EXISTS temp_services_ordered;
  
  RAISE NOTICE 'STEP 1 COMPLETE: Reviews redistributed across services';
END $$;

-- ============================================================================
-- STEP 2: REDISTRIBUTE REVIEWS ACROSS ALL USERS
-- ============================================================================
-- Spread reviews across all 11,314 users evenly
-- Each user will get ~86-87 reviews

DO $$
DECLARE
  total_reviews INTEGER;
  total_users INTEGER;
  reviews_per_user INTEGER;
  review_record RECORD;
BEGIN
  -- Get counts
  SELECT COUNT(*) INTO total_reviews FROM reviews;
  SELECT COUNT(*) INTO total_users FROM users;
  
  -- Calculate reviews per user
  reviews_per_user := total_reviews / total_users;
  
  RAISE NOTICE 'Redistributing % reviews across % users (~% reviews per user)', 
    total_reviews, total_users, reviews_per_user;
  
  -- Create temporary table with user IDs ordered
  CREATE TEMP TABLE IF NOT EXISTS temp_users_ordered AS
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
  FROM users
  ORDER BY id;
  
  -- Update reviews with round-robin user assignment
  FOR review_record IN 
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
    FROM reviews
    ORDER BY id
  LOOP
    UPDATE reviews
    SET user_id = (
      SELECT id 
      FROM temp_users_ordered 
      WHERE user_num = (review_record.review_num % total_users)
      LIMIT 1
    )
    WHERE id = review_record.id;
  END LOOP;
  
  DROP TABLE IF EXISTS temp_users_ordered;
  
  RAISE NOTICE 'STEP 2 COMPLETE: Reviews redistributed across users';
END $$;

-- ============================================================================
-- STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
-- ============================================================================
-- Distribute all 19,651 services across 6,000 users
-- Each user will own ~3-4 services

DO $$
DECLARE
  total_services INTEGER;
  target_users INTEGER := 6000;
  services_per_user INTEGER;
  service_record RECORD;
  user_ids UUID[];
  user_index INTEGER;
BEGIN
  -- Get total services
  SELECT COUNT(*) INTO total_services FROM services;
  
  -- Get 6,000 user IDs
  SELECT ARRAY_AGG(id) INTO user_ids
  FROM (
    SELECT id 
    FROM users 
    ORDER BY id 
    LIMIT target_users
  ) sub;
  
  -- Calculate services per user
  services_per_user := total_services / target_users;
  
  RAISE NOTICE 'Distributing % services across % users (~% services per user)', 
    total_services, target_users, services_per_user;
  
  -- Update services with round-robin user assignment
  user_index := 0;
  FOR service_record IN 
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS service_num
    FROM services
    ORDER BY id
  LOOP
    UPDATE services
    SET user_id = user_ids[(service_record.service_num % target_users) + 1]
    WHERE id = service_record.id;
  END LOOP;
  
  RAISE NOTICE 'STEP 3 COMPLETE: Services distributed across 6,000 users';
END $$;

-- ============================================================================
-- STEP 4: FIX ORPHANED IMAGES VIA REVIEWS
-- ============================================================================
-- Map images to users via reviews.author_avatar_image_id

UPDATE images i
SET user_id = (
  SELECT DISTINCT r.user_id
  FROM reviews r
  WHERE r.author_avatar_image_id = i.id
    AND r.user_id IS NOT NULL
  LIMIT 1
)
WHERE i.user_id IS NULL
AND EXISTS (
  SELECT 1 
  FROM reviews r 
  WHERE r.author_avatar_image_id = i.id 
    AND r.user_id IS NOT NULL
);

-- For images without reviews, assign to random users
UPDATE images i
SET user_id = (
  SELECT id 
  FROM users 
  ORDER BY RANDOM() 
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- ============================================================================
-- STEP 5: FIX ORPHANED QUALIFICATIONS VIA SERVICES
-- ============================================================================
-- Assign qualifications to users who own services (round-robin)

DO $$
DECLARE
  qual_record RECORD;
  user_ids UUID[];
  qual_index INTEGER := 0;
BEGIN
  -- Get all users who own services
  SELECT ARRAY_AGG(DISTINCT user_id) INTO user_ids
  FROM services
  WHERE user_id IS NOT NULL;
  
  -- Update qualifications with round-robin assignment
  FOR qual_record IN 
    SELECT id 
    FROM qualifications 
    WHERE user_id IS NULL
    ORDER BY id
  LOOP
    UPDATE qualifications
    SET user_id = user_ids[(qual_index % array_length(user_ids, 1)) + 1]
    WHERE id = qual_record.id;
    
    qual_index := qual_index + 1;
  END LOOP;
  
  RAISE NOTICE 'STEP 5 COMPLETE: Qualifications assigned to service owners';
END $$;

-- ============================================================================
-- STEP 6: FIX ORPHANED REVIEWS (if any remain)
-- ============================================================================
-- Map reviews to users via author name matching

UPDATE reviews r
SET user_id = u.id
FROM users u
WHERE r.user_id IS NULL
AND r.author IS NOT NULL
AND LOWER(TRIM(r.author)) = LOWER(TRIM(u.first_name || ' ' || COALESCE(u.last_name, '')));

-- For any remaining orphaned reviews, assign to random users
UPDATE reviews r
SET user_id = (
  SELECT id 
  FROM users 
  ORDER BY RANDOM() 
  LIMIT 1
)
WHERE r.user_id IS NULL;

COMMIT;

-- ============================================================================
-- VERIFICATION QUERIES (for manual checking)
-- ============================================================================
-- Run these after migration to verify:

-- SELECT COUNT(*) as total_services, 
--        COUNT(user_id) as services_with_user_id,
--        COUNT(*) - COUNT(user_id) as orphaned_services
-- FROM services;

-- SELECT COUNT(*) as total_images,
--        COUNT(user_id) as images_with_user_id,
--        COUNT(*) - COUNT(user_id) as orphaned_images
-- FROM images;

-- SELECT COUNT(*) as total_qualifications,
--        COUNT(user_id) as qualifications_with_user_id,
--        COUNT(*) - COUNT(user_id) as orphaned_qualifications
-- FROM qualifications;

-- SELECT COUNT(*) as total_reviews,
--        COUNT(user_id) as reviews_with_user_id,
--        COUNT(*) - COUNT(user_id) as orphaned_reviews
-- FROM reviews;

