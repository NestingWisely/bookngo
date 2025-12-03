-- Redistribute all reviews across first 6,000 users
-- This is MUCH faster than individual API calls

BEGIN;

DO $$ 
DECLARE
    total_reviews INTEGER;
    total_users INTEGER;
    reviews_per_user INTEGER;
BEGIN
    -- Get counts
    SELECT COUNT(*) INTO total_reviews FROM reviews;
    SELECT COUNT(*) INTO total_users FROM (SELECT id FROM users ORDER BY id LIMIT 6000) AS first_6000;
    
    RAISE NOTICE 'Total reviews: %', total_reviews;
    RAISE NOTICE 'Target users: %', total_users;
    
    -- Redistribute reviews using round-robin
    WITH numbered_reviews AS (
        SELECT 
            id,
            ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
        FROM reviews
    ),
    numbered_users AS (
        SELECT 
            id,
            ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
        FROM users
        ORDER BY id
        LIMIT 6000
    )
    UPDATE reviews r
    SET user_id = nu.id
    FROM numbered_reviews nr
    JOIN numbered_users nu ON (nr.review_num % total_users) = nu.user_num
    WHERE r.id = nr.id;
    
    RAISE NOTICE '✅ Reviews redistributed across % users', total_users;
END $$;

COMMIT;

-- Verify distribution
DO $$
DECLARE
    unique_users INTEGER;
    avg_reviews NUMERIC;
BEGIN
    SELECT COUNT(DISTINCT user_id) INTO unique_users
    FROM reviews
    WHERE user_id IN (SELECT id FROM users ORDER BY id LIMIT 6000);
    
    SELECT AVG(review_count) INTO avg_reviews
    FROM (
        SELECT user_id, COUNT(*) as review_count
        FROM reviews
        WHERE user_id IN (SELECT id FROM users ORDER BY id LIMIT 6000)
        GROUP BY user_id
    ) AS user_counts;
    
    RAISE NOTICE '📊 Distribution: % unique users have reviews', unique_users;
    RAISE NOTICE '📊 Average: % reviews per user', ROUND(avg_reviews, 2);
END $$;

