-- Extended Schema Migration
-- This migration extends the existing schema with additional tables and columns
-- It checks for existing tables and columns before creating/altering them

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- HOSTS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS hosts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  avatar TEXT,
  role TEXT,
  profile_link TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on hosts name for faster lookups
CREATE INDEX IF NOT EXISTS idx_hosts_name ON hosts(name);

-- ============================================================================
-- SERVICE PACKAGES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS service_packages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  price_unit TEXT NOT NULL CHECK (price_unit IN ('group', 'guest', 'person', 'hour', 'day')),
  duration TEXT,
  description TEXT,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on service_packages service_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_service_packages_service_id ON service_packages(service_id);

-- ============================================================================
-- QUALIFICATIONS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS qualifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  host_id UUID REFERENCES hosts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT,
  type TEXT CHECK (type IN ('experience', 'highlight', 'education')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on qualifications host_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_qualifications_host_id ON qualifications(host_id);

-- ============================================================================
-- REVIEWS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  service_id UUID REFERENCES services(id) ON DELETE CASCADE,
  author TEXT NOT NULL,
  author_avatar TEXT,
  author_location TEXT,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  date TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index on reviews service_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_reviews_service_id ON reviews(service_id);
-- Create index on reviews rating for sorting
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);

-- ============================================================================
-- EXTEND SERVICES TABLE
-- ============================================================================

-- Add host_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'host_id'
  ) THEN
    ALTER TABLE services ADD COLUMN host_id UUID REFERENCES hosts(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_services_host_id ON services(host_id);
  END IF;
END $$;

-- Add full_description column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'full_description'
  ) THEN
    ALTER TABLE services ADD COLUMN full_description TEXT;
  END IF;
END $$;

-- Add short_description column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'short_description'
  ) THEN
    ALTER TABLE services ADD COLUMN short_description TEXT;
  END IF;
END $$;

-- Add service_type column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'service_type'
  ) THEN
    ALTER TABLE services ADD COLUMN service_type TEXT;
  END IF;
END $$;

-- Add service_location column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'service_location'
  ) THEN
    ALTER TABLE services ADD COLUMN service_location TEXT;
  END IF;
END $$;

-- Add availability column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'availability'
  ) THEN
    ALTER TABLE services ADD COLUMN availability TEXT CHECK (availability IN ('available', 'unavailable', 'limited'));
  END IF;
END $$;

-- Add cancellation policy columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'cancellation_policy_type'
  ) THEN
    ALTER TABLE services ADD COLUMN cancellation_policy_type TEXT CHECK (cancellation_policy_type IN ('free', 'moderate', 'strict', 'custom'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'cancellation_policy_description'
  ) THEN
    ALTER TABLE services ADD COLUMN cancellation_policy_description TEXT;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'cancellation_policy_days_before'
  ) THEN
    ALTER TABLE services ADD COLUMN cancellation_policy_days_before INTEGER;
  END IF;
END $$;

-- Add guest requirements columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'guest_requirements_min_age'
  ) THEN
    ALTER TABLE services ADD COLUMN guest_requirements_min_age INTEGER;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'guest_requirements_max_guests'
  ) THEN
    ALTER TABLE services ADD COLUMN guest_requirements_max_guests INTEGER;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'guest_requirements_description'
  ) THEN
    ALTER TABLE services ADD COLUMN guest_requirements_description TEXT;
  END IF;
END $$;

-- Add accessibility columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'accessibility_description'
  ) THEN
    ALTER TABLE services ADD COLUMN accessibility_description TEXT;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'accessibility_learn_more_link'
  ) THEN
    ALTER TABLE services ADD COLUMN accessibility_learn_more_link TEXT;
  END IF;
END $$;

-- Add location columns if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_service_areas'
  ) THEN
    ALTER TABLE services ADD COLUMN location_service_areas JSONB;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_can_come_to_you'
  ) THEN
    ALTER TABLE services ADD COLUMN location_can_come_to_you BOOLEAN DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_can_come_to_me'
  ) THEN
    ALTER TABLE services ADD COLUMN location_can_come_to_me BOOLEAN DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_address'
  ) THEN
    ALTER TABLE services ADD COLUMN location_address TEXT;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_city'
  ) THEN
    ALTER TABLE services ADD COLUMN location_city TEXT;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_state'
  ) THEN
    ALTER TABLE services ADD COLUMN location_state TEXT;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'location_zip_code'
  ) THEN
    ALTER TABLE services ADD COLUMN location_zip_code TEXT;
  END IF;
END $$;

-- Add portfolio_images column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'portfolio_images'
  ) THEN
    ALTER TABLE services ADD COLUMN portfolio_images JSONB;
  END IF;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on new tables
ALTER TABLE hosts ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE qualifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access on hosts
DROP POLICY IF EXISTS "Allow public read access on hosts" ON hosts;
CREATE POLICY "Allow public read access on hosts" ON hosts
  FOR SELECT USING (true);

-- Create policies for public read access on service_packages
DROP POLICY IF EXISTS "Allow public read access on service_packages" ON service_packages;
CREATE POLICY "Allow public read access on service_packages" ON service_packages
  FOR SELECT USING (true);

-- Create policies for public read access on qualifications
DROP POLICY IF EXISTS "Allow public read access on qualifications" ON qualifications;
CREATE POLICY "Allow public read access on qualifications" ON qualifications
  FOR SELECT USING (true);

-- Create policies for public read access on reviews
DROP POLICY IF EXISTS "Allow public read access on reviews" ON reviews;
CREATE POLICY "Allow public read access on reviews" ON reviews
  FOR SELECT USING (true);

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT TIMESTAMP
-- ============================================================================

-- Create or replace function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for new tables
DROP TRIGGER IF EXISTS update_hosts_updated_at ON hosts;
CREATE TRIGGER update_hosts_updated_at BEFORE UPDATE ON hosts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_packages_updated_at ON service_packages;
CREATE TRIGGER update_service_packages_updated_at BEFORE UPDATE ON service_packages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_qualifications_updated_at ON qualifications;
CREATE TRIGGER update_qualifications_updated_at BEFORE UPDATE ON qualifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON reviews;
CREATE TRIGGER update_reviews_updated_at BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Extended schema migration completed successfully!';
END $$;

