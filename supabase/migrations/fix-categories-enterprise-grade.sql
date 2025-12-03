-- ============================================================================
-- ENTERPRISE-GRADE CATEGORIES TABLE FIXES
-- Fixes schema issues and implements automatic count maintenance
-- ============================================================================

-- Ensure UUID extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- FIX: Update categories table default for id (remove incorrect extensions. prefix)
-- ============================================================================

-- First, check if the incorrect default exists and fix it
DO $$
BEGIN
  -- Check if default uses incorrect syntax
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'categories' 
    AND column_name = 'id'
    AND column_default LIKE '%extensions.uuid_generate_v4%'
  ) THEN
    -- Fix the default value
    ALTER TABLE public.categories 
    ALTER COLUMN id SET DEFAULT uuid_generate_v4();
    
    RAISE NOTICE 'Fixed categories.id default value';
  END IF;
END $$;

-- ============================================================================
-- ENSURE: update_updated_at_column function exists
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- ============================================================================
-- ENSURE: Trigger exists for categories updated_at
-- ============================================================================

DROP TRIGGER IF EXISTS update_categories_updated_at ON public.categories;
CREATE TRIGGER update_categories_updated_at 
  BEFORE UPDATE ON public.categories 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ENTERPRISE FEATURE: Auto-update category count when services change
-- ============================================================================

-- Function to update a single category's count
CREATE OR REPLACE FUNCTION update_single_category_count(category_uuid UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE categories 
  SET count = (
    SELECT COUNT(*) 
    FROM services 
    WHERE category_id = category_uuid
  )
  WHERE id = category_uuid;
END;
$$ LANGUAGE 'plpgsql';

-- Function to update category counts when services are inserted/updated/deleted
CREATE OR REPLACE FUNCTION update_category_count_on_service_change()
RETURNS TRIGGER AS $$
DECLARE
  old_category_id UUID;
  new_category_id UUID;
BEGIN
  -- Determine which category IDs need updating
  IF TG_OP = 'INSERT' THEN
    new_category_id := NEW.category_id;
    old_category_id := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    new_category_id := NEW.category_id;
    old_category_id := OLD.category_id;
  ELSIF TG_OP = 'DELETE' THEN
    new_category_id := NULL;
    old_category_id := OLD.category_id;
  END IF;
  
  -- Update new category count
  IF new_category_id IS NOT NULL THEN
    PERFORM update_single_category_count(new_category_id);
  END IF;
  
  -- Update old category count if category changed or service deleted
  IF old_category_id IS NOT NULL AND old_category_id IS DISTINCT FROM new_category_id THEN
    PERFORM update_single_category_count(old_category_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE 'plpgsql';

-- Create trigger to auto-update category counts
DROP TRIGGER IF EXISTS update_category_count_on_service_insert ON public.services;
DROP TRIGGER IF EXISTS update_category_count_on_service_update ON public.services;
DROP TRIGGER IF EXISTS update_category_count_on_service_delete ON public.services;

CREATE TRIGGER update_category_count_on_service_insert
  AFTER INSERT ON public.services
  FOR EACH ROW
  WHEN (NEW.category_id IS NOT NULL)
  EXECUTE FUNCTION update_category_count_on_service_change();

CREATE TRIGGER update_category_count_on_service_update
  AFTER UPDATE OF category_id ON public.services
  FOR EACH ROW
  WHEN (OLD.category_id IS DISTINCT FROM NEW.category_id)
  EXECUTE FUNCTION update_category_count_on_service_change();

CREATE TRIGGER update_category_count_on_service_delete
  AFTER DELETE ON public.services
  FOR EACH ROW
  WHEN (OLD.category_id IS NOT NULL)
  EXECUTE FUNCTION update_category_count_on_service_change();

-- ============================================================================
-- ENTERPRISE FEATURE: Function to recalculate all category counts
-- ============================================================================

CREATE OR REPLACE FUNCTION recalculate_all_category_counts()
RETURNS TABLE(
  category_id UUID,
  category_name TEXT,
  old_count INTEGER,
  new_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  WITH category_updates AS (
    UPDATE categories c
    SET count = (
      SELECT COUNT(*)::INTEGER
      FROM services s
      WHERE s.category_id = c.id
    )
    RETURNING 
      c.id,
      c.name,
      c.count AS new_count
  )
  SELECT 
    cu.id,
    cu.name,
    NULL::INTEGER AS old_count, -- We don't track old count in this function
    cu.new_count
  FROM category_updates cu;
END;
$$ LANGUAGE 'plpgsql';

-- ============================================================================
-- INITIALIZE: Recalculate all category counts to ensure accuracy
-- ============================================================================

DO $$
DECLARE
  rec RECORD;
BEGIN
  -- Recalculate all category counts
  FOR rec IN 
    SELECT id, name
    FROM categories
  LOOP
    PERFORM update_single_category_count(rec.id);
  END LOOP;
  
  RAISE NOTICE 'Initialized all category counts';
END $$;

-- ============================================================================
-- ENTERPRISE FEATURE: Add constraint to ensure count is non-negative
-- ============================================================================

-- Add check constraint if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM pg_constraint 
    WHERE conname = 'categories_count_non_negative'
  ) THEN
    ALTER TABLE public.categories
    ADD CONSTRAINT categories_count_non_negative 
    CHECK (count IS NULL OR count >= 0);
    
    RAISE NOTICE 'Added count non-negative constraint';
  END IF;
END $$;

-- ============================================================================
-- ENTERPRISE FEATURE: Add index on count for filtering/sorting
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_categories_count ON public.categories(count) 
WHERE count IS NOT NULL;

-- ============================================================================
-- VERIFICATION: Display current state
-- ============================================================================

DO $$
DECLARE
  total_categories INTEGER;
  categories_with_count INTEGER;
  categories_without_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_categories FROM categories;
  SELECT COUNT(*) INTO categories_with_count FROM categories WHERE count IS NOT NULL;
  SELECT COUNT(*) INTO categories_without_count FROM categories WHERE count IS NULL;
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Categories Table Status:';
  RAISE NOTICE '  Total categories: %', total_categories;
  RAISE NOTICE '  With count: %', categories_with_count;
  RAISE NOTICE '  Without count: %', categories_without_count;
  RAISE NOTICE '========================================';
END $$;

