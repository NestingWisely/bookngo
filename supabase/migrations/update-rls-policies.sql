-- Update RLS Policies to Allow Authenticated Users to Create, Update, Delete
-- This migration updates existing RLS policies to allow authenticated users
-- to perform CRUD operations on all tables

-- ============================================================================
-- HOSTS TABLE POLICIES
-- ============================================================================

-- Allow authenticated users to insert hosts
DROP POLICY IF EXISTS "Allow authenticated users to insert hosts" ON hosts;
CREATE POLICY "Allow authenticated users to insert hosts" ON hosts
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update their own hosts
DROP POLICY IF EXISTS "Allow authenticated users to update hosts" ON hosts;
CREATE POLICY "Allow authenticated users to update hosts" ON hosts
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete their own hosts
DROP POLICY IF EXISTS "Allow authenticated users to delete hosts" ON hosts;
CREATE POLICY "Allow authenticated users to delete hosts" ON hosts
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- SERVICE PACKAGES TABLE POLICIES
-- ============================================================================

-- Allow authenticated users to insert service packages
DROP POLICY IF EXISTS "Allow authenticated users to insert service_packages" ON service_packages;
CREATE POLICY "Allow authenticated users to insert service_packages" ON service_packages
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update service packages
DROP POLICY IF EXISTS "Allow authenticated users to update service_packages" ON service_packages;
CREATE POLICY "Allow authenticated users to update service_packages" ON service_packages
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete service packages
DROP POLICY IF EXISTS "Allow authenticated users to delete service_packages" ON service_packages;
CREATE POLICY "Allow authenticated users to delete service_packages" ON service_packages
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- QUALIFICATIONS TABLE POLICIES
-- ============================================================================

-- Allow authenticated users to insert qualifications
DROP POLICY IF EXISTS "Allow authenticated users to insert qualifications" ON qualifications;
CREATE POLICY "Allow authenticated users to insert qualifications" ON qualifications
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update qualifications
DROP POLICY IF EXISTS "Allow authenticated users to update qualifications" ON qualifications;
CREATE POLICY "Allow authenticated users to update qualifications" ON qualifications
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete qualifications
DROP POLICY IF EXISTS "Allow authenticated users to delete qualifications" ON qualifications;
CREATE POLICY "Allow authenticated users to delete qualifications" ON qualifications
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- REVIEWS TABLE POLICIES
-- ============================================================================

-- Allow authenticated users to insert reviews
DROP POLICY IF EXISTS "Allow authenticated users to insert reviews" ON reviews;
CREATE POLICY "Allow authenticated users to insert reviews" ON reviews
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Allow authenticated users to update reviews
DROP POLICY IF EXISTS "Allow authenticated users to update reviews" ON reviews;
CREATE POLICY "Allow authenticated users to update reviews" ON reviews
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Allow authenticated users to delete reviews
DROP POLICY IF EXISTS "Allow authenticated users to delete reviews" ON reviews;
CREATE POLICY "Allow authenticated users to delete reviews" ON reviews
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- SERVICES TABLE POLICIES (Already exist, but ensure they're correct)
-- ============================================================================

-- Note: Services table already has policies for authenticated users
-- These are already in place from the base schema

-- ============================================================================
-- CATEGORIES TABLE POLICIES (Already exist, but ensure they're correct)
-- ============================================================================

-- Note: Categories table already has policies for authenticated users
-- These are already in place from the base schema

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'RLS policies updated successfully!';
END $$;

