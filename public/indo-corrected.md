-- ============================================================================
-- CORRECTED CATEGORIES TABLE SCHEMA
-- ============================================================================

-- Enable UUID extension (must be done first)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create or replace function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Create categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID NOT NULL DEFAULT uuid_generate_v4(), -- FIXED: removed "extensions."
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  count INTEGER NULL, -- NOTE: Not automatically maintained - calculated dynamically in app
  status TEXT NULL CHECK (status IN ('available', 'coming-soon')),
  description TEXT NULL,
  created_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NULL DEFAULT NOW(),
  image_id UUID NULL,
  CONSTRAINT categories_pkey PRIMARY KEY (id),
  CONSTRAINT categories_slug_key UNIQUE (slug),
  CONSTRAINT categories_image_id_fkey FOREIGN KEY (image_id) REFERENCES images (id) ON DELETE SET NULL,
  CONSTRAINT categories_status_check CHECK (
    status = ANY (ARRAY['available'::text, 'coming-soon'::text])
  )
) TABLESPACE pg_default;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_categories_image_id ON public.categories USING btree (image_id) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories USING btree (slug) TABLESPACE pg_default;
CREATE INDEX IF NOT EXISTS idx_categories_status ON public.categories USING btree (status) TABLESPACE pg_default;

-- Create trigger to update updated_at timestamp
DROP TRIGGER IF EXISTS update_categories_updated_at ON public.categories;
CREATE TRIGGER update_categories_updated_at 
  BEFORE UPDATE ON public.categories 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- RECOMMENDATION: Auto-update count field
-- ============================================================================
-- The count field is currently NOT automatically maintained.
-- Option 1: Calculate dynamically (current approach - see getServiceCountsByCategory)
-- Option 2: Create a trigger to auto-update count (see below)

-- Optional: Function to update category count
CREATE OR REPLACE FUNCTION update_category_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update count when service category_id changes
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.category_id IS NOT NULL THEN
      UPDATE categories 
      SET count = (
        SELECT COUNT(*) 
        FROM services 
        WHERE category_id = NEW.category_id
      )
      WHERE id = NEW.category_id;
    END IF;
    
    -- Update old category count if category_id changed
    IF TG_OP = 'UPDATE' AND OLD.category_id IS DISTINCT FROM NEW.category_id AND OLD.category_id IS NOT NULL THEN
      UPDATE categories 
      SET count = (
        SELECT COUNT(*) 
        FROM services 
        WHERE category_id = OLD.category_id
      )
      WHERE id = OLD.category_id;
    END IF;
  END IF;
  
  -- Update count when service is deleted
  IF TG_OP = 'DELETE' AND OLD.category_id IS NOT NULL THEN
    UPDATE categories 
    SET count = (
      SELECT COUNT(*) 
      FROM services 
      WHERE category_id = OLD.category_id
    )
    WHERE id = OLD.category_id;
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE 'plpgsql';

-- Optional: Trigger to auto-update category count
-- DROP TRIGGER IF EXISTS update_category_count_trigger ON public.services;
-- CREATE TRIGGER update_category_count_trigger
--   AFTER INSERT OR UPDATE OF category_id OR DELETE ON public.services
--   FOR EACH ROW
--   EXECUTE FUNCTION update_category_count();

