-- Fast redistribution: Update all reviews in batches with progress
BEGIN;

SET statement_timeout = 0;

DO $$ 
DECLARE
    total_reviews INTEGER;
    total_users INTEGER;
    start_time TIMESTAMP;
    batch_size INTEGER := 50000;
    processed_count INTEGER := 0;
    batch_num INTEGER := 0;
    min_id UUID;
    max_id UUID;
    current_min_id UUID;
    batch_review_count INTEGER;
    total_batches INTEGER;
BEGIN
    start_time := clock_timestamp();
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'REDISTRIBUTING REVIEWS';
    RAISE NOTICE '========================================';
    
    -- Get counts
    SELECT COUNT(*) INTO total_reviews FROM reviews;
    
    SELECT COUNT(*) INTO total_users 
    FROM (SELECT id FROM users ORDER BY id LIMIT 6000) u;
    
    total_batches := CEIL(total_reviews::NUMERIC / batch_size);
    
    RAISE NOTICE 'Total reviews: %', total_reviews;
    RAISE NOTICE 'Target users: %', total_users;
    RAISE NOTICE 'Batch size: %', batch_size;
    RAISE NOTICE 'Total batches: %', total_batches;
    RAISE NOTICE '';
    RAISE NOTICE 'Starting batch processing...';
    RAISE NOTICE '';
    
    -- Create user mapping temp table
    CREATE TEMP TABLE IF NOT EXISTS user_mapping AS
    SELECT 
        id,
        ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
    FROM users
    ORDER BY id
    LIMIT 6000;
    
    CREATE INDEX IF NOT EXISTS idx_user_mapping_num ON user_mapping(user_num);
    
    -- Process in batches using OFFSET (simpler, avoids deadlocks)
    WHILE processed_count < total_reviews LOOP
        batch_num := batch_num + 1;
        
        RAISE NOTICE '🔄 Batch %/%: Processing reviews...', batch_num, total_batches;
        
        -- Update batch using efficient CTE with explicit OFFSET
        WITH numbered_reviews AS (
            SELECT 
                id,
                (ROW_NUMBER() OVER (ORDER BY id) - 1) % total_users AS user_idx
            FROM reviews
            ORDER BY id
            OFFSET processed_count
            LIMIT batch_size
        ),
        updated AS (
            UPDATE reviews r
            SET user_id = um.id
            FROM numbered_reviews nr
            JOIN user_mapping um ON nr.user_idx = um.user_num
            WHERE r.id = nr.id
            RETURNING r.id
        )
        SELECT COUNT(*) INTO batch_review_count FROM updated;
        
        processed_count := processed_count + batch_review_count;
        
        -- Progress update
        RAISE NOTICE '✅ Batch %/% COMPLETE: % reviews processed (%.1f%%)', 
            batch_num,
            total_batches,
            processed_count,
            ROUND((processed_count::NUMERIC / total_reviews) * 100, 1);
        
        -- Exit if no more reviews processed
        IF batch_review_count = 0 THEN
            EXIT;
        END IF;
    END LOOP;
    
    -- Cleanup
    DROP TABLE IF EXISTS user_mapping;
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ Redistribution complete!';
    RAISE NOTICE 'Total processed: % reviews', processed_count;
    RAISE NOTICE 'Execution time: %', clock_timestamp() - start_time;
END $$;

-- Verify results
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
    
    RAISE NOTICE '';
    RAISE NOTICE 'Verification:';
    RAISE NOTICE 'Unique users with reviews: %', unique_users;
    RAISE NOTICE 'Average reviews per user: %', avg_reviews;
END $$;

COMMIT;

