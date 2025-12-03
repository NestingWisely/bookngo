-- ============================================================================
-- REDISTRIBUTE REVIEWS AND FIX ORPHANED RECORDS (V2 - Pure SQL, No Loops)
-- ============================================================================
-- This migration uses pure SQL bulk operations for maximum performance
-- ============================================================================

BEGIN;

-- ============================================================================
-- STEP 1: REDISTRIBUTE REVIEWS ACROSS ALL SERVICES
-- ============================================================================
-- Spread reviews across all services using modulo operation

UPDATE reviews r
SET service_id = (
  SELECT id 
  FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS rn
    FROM services
  ) s
  WHERE s.rn = (
    SELECT (ROW_NUMBER() OVER (ORDER BY r2.id) - 1) % (SELECT COUNT(*) FROM services)
    FROM reviews r2
    WHERE r2.id = r.id
  )
  LIMIT 1
);

-- ============================================================================
-- STEP 2: REDISTRIBUTE REVIEWS ACROSS ALL USERS
-- ============================================================================
-- Spread reviews across all users using modulo operation

UPDATE reviews r
SET user_id = (
  SELECT id 
  FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY id) - 1 AS rn
    FROM users
  ) u
  WHERE u.rn = (
    SELECT (ROW_NUMBER() OVER (ORDER BY r2.id) - 1) % (SELECT COUNT(*) FROM users)
    FROM reviews r2
    WHERE r2.id = r.id
  )
  LIMIT 1
);

-- ============================================================================
-- STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
-- ============================================================================
-- Distribute all services across first 6,000 users

UPDATE services s
SET user_id = (
  SELECT id 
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
WHERE user_id IS NULL;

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

-- For remaining orphaned images, assign to random users
UPDATE images i
SET user_id = (
  SELECT id 
  FROM users 
  ORDER BY RANDOM() 
  LIMIT 1
)
WHERE i.user_id IS NULL;

-- ============================================================================
-- STEP 5: FIX ORPHANED QUALIFICATIONS
-- ============================================================================
-- Assign qualifications to users who own services (round-robin)

UPDATE qualifications q
SET user_id = (
  SELECT id 
  FROM (
    SELECT DISTINCT user_id as id, ROW_NUMBER() OVER (ORDER BY user_id) - 1 AS rn
    FROM services
    WHERE user_id IS NOT NULL
  ) u
  WHERE u.rn = (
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

