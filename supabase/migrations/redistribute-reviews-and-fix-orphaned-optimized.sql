-- ============================================================================
-- REDISTRIBUTE REVIEWS AND FIX ORPHANED RECORDS (OPTIMIZED - TEMP TABLES)
-- ============================================================================
-- Uses temporary tables for efficient bulk updates
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: REDISTRIBUTE REVIEWS ACROSS ALL SERVICES
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 1: Redistributing reviews across services...';
END $$;

-- Create temp table with review-to-service mapping
CREATE TEMP TABLE review_service_mapping AS
SELECT 
  r.id as review_id,
  s.id as service_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
  FROM reviews
) r
CROSS JOIN LATERAL (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS service_num
  FROM services
  LIMIT 1
  OFFSET (r.review_num % (SELECT COUNT(*) FROM services))
) s;

-- Update reviews using temp table
UPDATE reviews r
SET service_id = rsm.service_id
FROM review_service_mapping rsm
WHERE r.id = rsm.review_id;

DROP TABLE review_service_mapping;

DO $$
BEGIN
  RAISE NOTICE 'STEP 1 COMPLETE: Reviews redistributed across services';
END $$;

-- ============================================================================
-- STEP 2: REDISTRIBUTE REVIEWS ACROSS ALL USERS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 2: Redistributing reviews across users...';
END $$;

-- Create temp table with review-to-user mapping
CREATE TEMP TABLE review_user_mapping AS
SELECT 
  r.id as review_id,
  u.id as user_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
  FROM reviews
) r
CROSS JOIN LATERAL (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
  FROM users
  LIMIT 1
  OFFSET (r.review_num % (SELECT COUNT(*) FROM users))
) u;

-- Update reviews using temp table
UPDATE reviews r
SET user_id = rum.user_id
FROM review_user_mapping rum
WHERE r.id = rum.review_id;

DROP TABLE review_user_mapping;

DO $$
BEGIN
  RAISE NOTICE 'STEP 2 COMPLETE: Reviews redistributed across users';
END $$;

-- ============================================================================
-- STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 3: Distributing services across 6,000 users...';
END $$;

-- Create temp table with service-to-user mapping
CREATE TEMP TABLE service_user_mapping AS
SELECT 
  s.id as service_id,
  u.id as user_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS service_num
  FROM services
  WHERE user_id IS NULL
) s
CROSS JOIN LATERAL (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
  FROM users
  LIMIT 6000
  OFFSET (s.service_num % 6000)
) u;

-- Update services using temp table
UPDATE services s
SET user_id = sum.user_id
FROM service_user_mapping sum
WHERE s.id = sum.service_id;

DROP TABLE service_user_mapping;

DO $$
BEGIN
  RAISE NOTICE 'STEP 3 COMPLETE: Services distributed across 6,000 users';
END $$;

-- ============================================================================
-- STEP 4: FIX ORPHANED IMAGES VIA REVIEWS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 4: Fixing orphaned images...';
END $$;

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

-- For remaining orphaned images
CREATE TEMP TABLE image_user_mapping AS
SELECT 
  i.id as image_id,
  u.id as user_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS image_num
  FROM images
  WHERE user_id IS NULL
) i
CROSS JOIN LATERAL (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
  FROM users
  LIMIT 1000
  OFFSET (i.image_num % 1000)
) u;

UPDATE images i
SET user_id = ium.user_id
FROM image_user_mapping ium
WHERE i.id = ium.image_id;

DROP TABLE image_user_mapping;

DO $$
BEGIN
  RAISE NOTICE 'STEP 4 COMPLETE: Images fixed';
END $$;

-- ============================================================================
-- STEP 5: FIX ORPHANED QUALIFICATIONS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 5: Fixing orphaned qualifications...';
END $$;

CREATE TEMP TABLE qualification_user_mapping AS
SELECT 
  q.id as qualification_id,
  so.id as user_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS qual_num
  FROM qualifications
  WHERE user_id IS NULL
) q
CROSS JOIN LATERAL (
  SELECT DISTINCT user_id as id, ROW_NUMBER() OVER (ORDER BY user_id) - 1 AS owner_num
  FROM services
  WHERE user_id IS NOT NULL
  LIMIT 1
  OFFSET (q.qual_num % (SELECT COUNT(DISTINCT user_id) FROM services WHERE user_id IS NOT NULL))
) so;

UPDATE qualifications q
SET user_id = qum.user_id
FROM qualification_user_mapping qum
WHERE q.id = qum.qualification_id;

DROP TABLE qualification_user_mapping;

DO $$
BEGIN
  RAISE NOTICE 'STEP 5 COMPLETE: Qualifications fixed';
END $$;

-- ============================================================================
-- STEP 6: FIX ORPHANED REVIEWS
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'STEP 6: Fixing orphaned reviews...';
END $$;

UPDATE reviews r
SET user_id = u.id
FROM users u
WHERE r.user_id IS NULL
AND r.author IS NOT NULL
AND LOWER(TRIM(r.author)) = LOWER(TRIM(u.first_name || ' ' || COALESCE(u.last_name, '')));

-- For any remaining orphaned reviews
CREATE TEMP TABLE review_user_mapping_remaining AS
SELECT 
  r.id as review_id,
  u.id as user_id
FROM (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
  FROM reviews
  WHERE user_id IS NULL
) r
CROSS JOIN LATERAL (
  SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
  FROM users
  LIMIT 1
  OFFSET (r.review_num % (SELECT COUNT(*) FROM users))
) u;

UPDATE reviews r
SET user_id = rum.user_id
FROM review_user_mapping_remaining rum
WHERE r.id = rum.review_id;

DROP TABLE review_user_mapping_remaining;

DO $$
BEGIN
  RAISE NOTICE 'STEP 6 COMPLETE: Reviews fixed';
  RAISE NOTICE '✅ ALL STEPS COMPLETE - Migration finished successfully!';
END $$;

COMMIT;
