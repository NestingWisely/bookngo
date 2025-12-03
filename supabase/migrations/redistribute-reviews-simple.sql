-- Simple, fast redistribution of reviews across 6,000 users
-- This uses a single efficient UPDATE statement

BEGIN;

-- Disable timeout
SET statement_timeout = 0;

DO $$ 
DECLARE
    total_reviews INTEGER;
    total_users INTEGER;
    start_time TIMESTAMP;
BEGIN
    start_time := clock_timestamp();
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'REDISTRIBUTING REVIEWS';
    RAISE NOTICE '========================================';
    
    -- Get counts
    SELECT COUNT(*) INTO total_reviews FROM reviews;
    
    SELECT COUNT(*) INTO total_users 
    FROM users
    ORDER BY id
    LIMIT 6000;
    
    RAISE NOTICE 'Total reviews: %', total_reviews;
    RAISE NOTICE 'Target users: %', total_users;
    RAISE NOTICE 'Starting update...';
    
    -- Single efficient UPDATE using CTE with direct join
    WITH user_list AS (
        SELECT 
            id,
            ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
        FROM users
        ORDER BY id
        LIMIT 6000
    ),
    review_updates AS (
        SELECT 
            r.id,
            ul.id AS new_user_id
        FROM reviews r
        CROSS JOIN LATERAL (
            SELECT id
            FROM user_list
            OFFSET ((SELECT COUNT(*) FROM reviews r2 WHERE r2.id < r.id) % total_users)
            LIMIT 1
        ) ul
    )
    UPDATE reviews r
    SET user_id = ru.new_user_id
    FROM review_updates ru
    WHERE r.id = ru.id;
    
    RAISE NOTICE '✅ Update complete!';
    RAISE NOTICE 'Execution time: %', clock_timestamp() - start_time;
END $$;

-- Verify
DO $$
DECLARE
    unique_users INTEGER;
    avg_reviews NUMERIC;
BEGIN
    SELECT COUNT(DISTINCT user_id) INTO unique_users
    FROM reviews
    WHERE user_id IN (SELECT id FROM users ORDER BY id LIMIT 6000);
    
    SELECT ROUND(AVG(cnt), 2) INTO avg_reviews
    FROM (
        SELECT COUNT(*) as cnt
        FROM reviews
        WHERE user_id IN (SELECT id FROM users ORDER BY id LIMIT 6000)
        GROUP BY user_id
    ) counts;
    
    RAISE NOTICE 'Unique users with reviews: %', unique_users;
    RAISE NOTICE 'Average reviews per user: %', avg_reviews;
END $$;

COMMIT;

