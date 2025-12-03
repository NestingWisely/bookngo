-- Redistribute all reviews across first 6,000 users using PostgreSQL parallel processing
-- This migration uses parallel query execution for maximum performance

BEGIN;

-- Disable statement timeout for this migration
SET statement_timeout = 0;

-- Enable parallel processing
SET max_parallel_workers_per_gather = 4;
SET parallel_setup_cost = 100;
SET parallel_tuple_cost = 0.1;

DO $$ 
DECLARE
    total_reviews INTEGER;
    total_users INTEGER;
    start_time TIMESTAMP;
    end_time TIMESTAMP;
    batch_size INTEGER := 50000;
    current_offset INTEGER := 0;
    batch_count INTEGER := 0;
    total_batches INTEGER;
    min_id UUID;
    max_id UUID;
    current_min_id UUID;
    batch_review_count INTEGER;
BEGIN
    start_time := clock_timestamp();
    
    -- Get counts
    SELECT COUNT(*) INTO total_reviews FROM reviews;
    
    SELECT COUNT(*) INTO total_users 
    FROM (
        SELECT id 
        FROM users 
        ORDER BY id 
        LIMIT 6000
    ) AS first_6000;
    
    total_batches := CEIL(total_reviews::NUMERIC / batch_size);
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'REDISTRIBUTING REVIEWS ACROSS USERS';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Total reviews: %', total_reviews;
    RAISE NOTICE 'Target users: %', total_users;
    RAISE NOTICE 'Expected average: % reviews per user', ROUND(total_reviews::NUMERIC / total_users, 2);
    RAISE NOTICE 'Total batches: %', total_batches;
    RAISE NOTICE '';
    RAISE NOTICE 'Starting redistribution (using parallel processing)...';
    
    -- Redistribute reviews using round-robin with parallel processing
    -- Use a more efficient approach with temporary table for better performance
    CREATE TEMP TABLE IF NOT EXISTS user_mapping AS
    SELECT 
        id,
        ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
    FROM users
    ORDER BY id
    LIMIT 6000;
    
    CREATE INDEX IF NOT EXISTS idx_user_mapping_num ON user_mapping(user_num);
    
    RAISE NOTICE 'Created user mapping with % users', total_users;
    RAISE NOTICE 'Updating reviews in batches (this will take several minutes)...';
    RAISE NOTICE 'Using ID-based batching for better performance...';
    
    -- Get min and max IDs for range-based processing
    SELECT MIN(id), MAX(id) INTO min_id, max_id FROM reviews;
    current_min_id := min_id;
    
    -- Process in batches using ID ranges (much faster than OFFSET)
    WHILE current_min_id IS NOT NULL LOOP
        batch_count := batch_count + 1;
        
        RAISE NOTICE '🔄 Starting batch %/%...', batch_count, total_batches;
        
        -- Update this batch using ID range (much faster than OFFSET)
        WITH batch_reviews AS (
            SELECT 
                id,
                (ROW_NUMBER() OVER (ORDER BY id) + current_offset - 1) % total_users AS user_index
            FROM reviews
            WHERE id >= current_min_id
            ORDER BY id
            LIMIT batch_size
        ),
        updated_count AS (
            UPDATE reviews r
            SET user_id = um.id
            FROM batch_reviews br
            JOIN user_mapping um ON br.user_index = um.user_num
            WHERE r.id = br.id
            RETURNING r.id
        )
        SELECT COUNT(*) INTO batch_review_count FROM updated_count;
        
        current_offset := current_offset + batch_review_count;
        
        -- Get next starting ID for next batch
        SELECT MIN(id) INTO current_min_id
        FROM reviews
        WHERE id > (
            SELECT COALESCE(MAX(id), current_min_id)
            FROM reviews
            WHERE id >= current_min_id
            ORDER BY id
            LIMIT batch_size
        );
        
        -- Show progress every batch
        RAISE NOTICE '✅ Batch %/% COMPLETE: % reviews processed (%.1f%%)', 
            batch_count,
            total_batches,
            current_offset,
            ROUND((current_offset::NUMERIC / total_reviews) * 100, 1);
        
        -- Exit if no more reviews
        IF batch_review_count = 0 OR current_min_id IS NULL THEN
            EXIT;
        END IF;
    END LOOP;
    
    RAISE NOTICE 'All batches processed!';
    
    DROP TABLE IF EXISTS user_mapping;
    
    end_time := clock_timestamp();
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ Redistribution complete!';
    RAISE NOTICE 'Execution time: %', end_time - start_time;
END $$;

-- Verify distribution
DO $$
DECLARE
    unique_users INTEGER;
    avg_reviews NUMERIC;
    min_reviews INTEGER;
    max_reviews INTEGER;
    reviews_with_user_id INTEGER;
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'VERIFICATION';
    RAISE NOTICE '========================================';
    
    -- Count reviews with user_id
    SELECT COUNT(*) INTO reviews_with_user_id
    FROM reviews
    WHERE user_id IS NOT NULL;
    
    RAISE NOTICE 'Reviews with user_id: %', reviews_with_user_id;
    
    -- Count unique users with reviews (from first 6000)
    SELECT COUNT(DISTINCT user_id) INTO unique_users
    FROM reviews
    WHERE user_id IN (
        SELECT id 
        FROM users 
        ORDER BY id 
        LIMIT 6000
    );
    
    RAISE NOTICE 'Unique users with reviews: %', unique_users;
    
    -- Get distribution stats
    SELECT 
        COUNT(DISTINCT user_id),
        ROUND(AVG(review_count), 2),
        MIN(review_count),
        MAX(review_count)
    INTO 
        unique_users,
        avg_reviews,
        min_reviews,
        max_reviews
    FROM (
        SELECT 
            user_id, 
            COUNT(*) as review_count
        FROM reviews
        WHERE user_id IN (
            SELECT id 
            FROM users 
            ORDER BY id 
            LIMIT 6000
        )
        GROUP BY user_id
    ) AS user_counts;
    
    RAISE NOTICE 'Average reviews per user: %', avg_reviews;
    RAISE NOTICE 'Min reviews per user: %', min_reviews;
    RAISE NOTICE 'Max reviews per user: %', max_reviews;
    RAISE NOTICE '';
    RAISE NOTICE '✅ Verification complete!';
    RAISE NOTICE '========================================';
END $$;

COMMIT;

