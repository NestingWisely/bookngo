-- ============================================================================
-- REDISTRIBUTE REVIEWS AND FIX ORPHANED RECORDS (V3 - Efficient Bulk SQL)
-- ============================================================================
-- Uses efficient CTEs and bulk operations for maximum performance
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: REDISTRIBUTE REVIEWS ACROSS ALL SERVICES
-- ============================================================================

UPDATE reviews r
SET service_id = (
  SELECT s.id
  FROM services s
  ORDER BY s.id
  OFFSET (SELECT (ROW_NUMBER() OVER (ORDER BY r2.id) - 1) % (SELECT COUNT(*) FROM services)
          FROM reviews r2
          WHERE r2.id = r.id)
  LIMIT 1
);

-- ============================================================================
-- STEP 2: REDISTRIBUTE REVIEWS ACROSS ALL USERS
-- ============================================================================

UPDATE reviews r
SET user_id = (
  SELECT u.id
  FROM users u
  ORDER BY u.id
  OFFSET (SELECT (ROW_NUMBER() OVER (ORDER BY r2.id) - 1) % (SELECT COUNT(*) FROM users)
          FROM reviews r2
          WHERE r2.id = r.id)
  LIMIT 1
);

-- ============================================================================
-- STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
-- ============================================================================

UPDATE services s
SET user_id = (
  SELECT u.id
  FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS rn
    FROM users
    LIMIT 6000
  ) u
  WHERE u.rn = (
    SELECT (ROW_NUMBER() OVER (ORDER BY s2.id) - 1) % 6000
    FROM services s2
    WHERE s2.id = s.id
  )
  LIMIT 1
)
WHERE s.user_id IS NULL;

-- ============================================================================
-- STEP 4: FIX ORPHANED IMAGES VIA REVIEWS
-- ============================================================================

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

-- For remaining orphaned images, assign to first 1000 users round-robin
UPDATE images i
SET user_id = (
  SELECT u.id
  FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS rn
    FROM users
    LIMIT 1000
  ) u
  WHERE u.rn = (
    SELECT (ROW_NUMBER() OVER (ORDER BY i2.id) - 1) % 1000
    FROM images i2
    WHERE i2.id = i.id
  )
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- ============================================================================
-- STEP 5: FIX ORPHANED QUALIFICATIONS
-- ============================================================================

UPDATE qualifications q
SET user_id = (
  SELECT so.id
  FROM (
    SELECT DISTINCT user_id as id, ROW_NUMBER() OVER (ORDER BY user_id) - 1 AS rn
    FROM services
    WHERE user_id IS NOT NULL
  ) so
  WHERE so.rn = (
    SELECT (ROW_NUMBER() OVER (ORDER BY q2.id) - 1) % (
      SELECT COUNT(DISTINCT user_id) 
      FROM services 
      WHERE user_id IS NOT NULL
    )
    FROM qualifications q2
    WHERE q2.id = q.id
  )
  LIMIT 1
)
WHERE q.user_id IS NULL;

-- ============================================================================
-- STEP 6: FIX ORPHANED REVIEWS
-- ============================================================================

UPDATE reviews r
SET user_id = u.id
FROM users u
WHERE r.user_id IS NULL
AND r.author IS NOT NULL
AND LOWER(TRIM(r.author)) = LOWER(TRIM(u.first_name || ' ' || COALESCE(u.last_name, '')));

-- For any remaining orphaned reviews, assign to users round-robin
UPDATE reviews r
SET user_id = (
  SELECT u.id
  FROM users u
  ORDER BY u.id
  OFFSET (SELECT (ROW_NUMBER() OVER (ORDER BY r2.id) - 1) % (SELECT COUNT(*) FROM users)
          FROM reviews r2
          WHERE r2.id = r.id)
  LIMIT 1
)
WHERE r.user_id IS NULL;

COMMIT;

