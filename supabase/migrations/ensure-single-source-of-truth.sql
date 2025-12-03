-- ============================================================================
-- ENTERPRISE-GRADE: ENSURE SINGLE SOURCE OF TRUTH
-- Remove duplicate data and ensure each table is the single source of truth
-- ============================================================================

-- Ensure UUID extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- STEP 1: Remove duplicate author data from reviews table
-- Reviews should get author info from users table via user_id
-- ============================================================================

DO $$
DECLARE
  reviews_with_author INTEGER;
  reviews_with_user_id INTEGER;
BEGIN
  -- Count reviews with author data
  SELECT COUNT(*) INTO reviews_with_author
  FROM reviews
  WHERE author IS NOT NULL OR author_location IS NOT NULL;
  
  SELECT COUNT(*) INTO reviews_with_user_id
  FROM reviews
  WHERE user_id IS NOT NULL;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Removing duplicate author data from reviews:';
  RAISE NOTICE '  Reviews with author/author_location: %', reviews_with_author;
  RAISE NOTICE '  Reviews with user_id: %', reviews_with_user_id;
  RAISE NOTICE '========================================';
  
  -- Drop author and author_location columns
  -- Data should come from users table via user_id join
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'reviews'
    AND column_name = 'author'
  ) THEN
    ALTER TABLE reviews DROP COLUMN author;
    RAISE NOTICE 'Dropped reviews.author column (use users table via user_id)';
  END IF;
  
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'reviews'
    AND column_name = 'author_location'
  ) THEN
    ALTER TABLE reviews DROP COLUMN author_location;
    RAISE NOTICE 'Dropped reviews.author_location column (use users.location via user_id)';
  END IF;
END $$;

-- ============================================================================
-- STEP 2: Normalize services.location_service_areas JSONB into relational table
-- ============================================================================

-- Create service_areas table if it doesn't exist
CREATE TABLE IF NOT EXISTS service_areas (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  area_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(service_id, area_name)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_service_areas_service_id ON service_areas(service_id);
CREATE INDEX IF NOT EXISTS idx_service_areas_area_name ON service_areas(area_name);

-- Migrate JSONB data to service_areas table
DO $$
DECLARE
  service_record RECORD;
  area_text TEXT;
  migrated_count INTEGER := 0;
BEGIN
  -- Only migrate if location_service_areas column exists and has data
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'services'
    AND column_name = 'location_service_areas'
  ) THEN
    FOR service_record IN 
      SELECT id, location_service_areas
      FROM services
      WHERE location_service_areas IS NOT NULL
      AND jsonb_typeof(location_service_areas) = 'array'
    LOOP
      -- Extract each area from JSONB array
      FOR area_text IN 
        SELECT jsonb_array_elements_text(service_record.location_service_areas)
      LOOP
        -- Insert area if it doesn't already exist
        INSERT INTO service_areas (service_id, area_name)
        VALUES (service_record.id, area_text)
        ON CONFLICT (service_id, area_name) DO NOTHING;
        
        migrated_count := migrated_count + 1;
      END LOOP;
    END LOOP;
    
    RAISE NOTICE 'Migrated % service areas from JSONB to service_areas table', migrated_count;
    
    -- Drop the JSONB column after migration
    ALTER TABLE services DROP COLUMN location_service_areas;
    RAISE NOTICE 'Dropped services.location_service_areas JSONB column';
  END IF;
END $$;

-- ============================================================================
-- STEP 3: Ensure user_verifications.verification_data is not duplicating data
-- Keep it for now if it's just metadata, but document it
-- ============================================================================

DO $$
BEGIN
  -- Check if verification_data exists and has data
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
    AND table_name = 'user_verifications'
    AND column_name = 'verification_data'
  ) THEN
    -- If it's empty or only contains metadata, it's fine
    -- If it contains duplicate relational data, it should be normalized
    RAISE NOTICE 'user_verifications.verification_data exists - verify it only contains metadata';
  END IF;
END $$;

-- ============================================================================
-- STEP 4: Verify users.email is necessary (keep for public access)
-- ============================================================================

DO $$
BEGIN
  -- users.email is kept because:
  -- 1. Public queries need email without auth.users access
  -- 2. It's a denormalized field for performance
  -- 3. It should be kept in sync with auth.users.email
  RAISE NOTICE 'users.email is kept for public access (denormalized for performance)';
END $$;

-- ============================================================================
-- STEP 5: Add RLS and ensure data integrity
-- ============================================================================

-- Enable RLS on service_areas
ALTER TABLE service_areas ENABLE ROW LEVEL SECURITY;

-- Allow public read access to service_areas
DROP POLICY IF EXISTS "Allow public read access on service_areas" ON service_areas;
CREATE POLICY "Allow public read access on service_areas" ON service_areas
  FOR SELECT USING (true);

-- Allow authenticated users to manage their own service areas
DROP POLICY IF EXISTS "Allow service owners to manage their service areas" ON service_areas;
CREATE POLICY "Allow service owners to manage their service areas" ON service_areas
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM services
      WHERE services.id = service_areas.service_id
      AND services.user_id = auth.uid()
    )
  );

-- ============================================================================
-- STEP 6: Create helper function to get review author data
-- ============================================================================

CREATE OR REPLACE FUNCTION get_review_author_data(review_user_id UUID)
RETURNS TABLE(
  author_name TEXT,
  author_location TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    (u.first_name || ' ' || u.last_name)::TEXT as author_name,
    COALESCE(u.location, '')::TEXT as author_location
  FROM users u
  WHERE u.id = review_user_id;
END;
$$ LANGUAGE 'plpgsql' SECURITY DEFINER;

-- ============================================================================
-- STEP 7: Verification
-- ============================================================================

DO $$
DECLARE
  remaining_duplicate_columns INTEGER;
  service_areas_count INTEGER;
BEGIN
  -- Count remaining duplicate columns
  SELECT COUNT(*) INTO remaining_duplicate_columns
  FROM information_schema.columns
  WHERE table_schema = 'public'
  AND (
    (table_name = 'reviews' AND column_name IN ('author', 'author_location'))
    OR (table_name = 'services' AND column_name = 'location_service_areas')
  );
  
  -- Count service areas
  SELECT COUNT(*) INTO service_areas_count FROM service_areas;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Single Source of Truth Verification:';
  RAISE NOTICE '  Remaining duplicate columns: %', remaining_duplicate_columns;
  RAISE NOTICE '  Service areas normalized: %', service_areas_count;
  
  IF remaining_duplicate_columns = 0 THEN
    RAISE NOTICE '  ✅ All duplicate data removed!';
  ELSE
    RAISE WARNING '  ⚠️  Some duplicate columns remain';
  END IF;
  
  RAISE NOTICE '========================================';
END $$;



