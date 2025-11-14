-- Customers Table Migration
-- This migration creates the customers table and adds customer_id to reviews table
-- It checks for existing tables and columns before creating/altering them

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CUSTOMERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  avatar TEXT,
  location TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes on customers table
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(first_name, last_name);
CREATE INDEX IF NOT EXISTS idx_customers_location ON customers(location);

-- ============================================================================
-- UPDATE REVIEWS TABLE
-- ============================================================================

-- Add customer_id column to reviews table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'reviews' 
    AND column_name = 'customer_id'
  ) THEN
    ALTER TABLE reviews ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;
    CREATE INDEX IF NOT EXISTS idx_reviews_customer_id ON reviews(customer_id);
  END IF;
END $$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on customers table
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access on customers
DROP POLICY IF EXISTS "Allow public read access on customers" ON customers;
CREATE POLICY "Allow public read access on customers" ON customers
  FOR SELECT USING (true);

-- Create policies for authenticated users to insert customers
DROP POLICY IF EXISTS "Allow authenticated users to insert customers" ON customers;
CREATE POLICY "Allow authenticated users to insert customers" ON customers
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Create policies for authenticated users to update customers
DROP POLICY IF EXISTS "Allow authenticated users to update customers" ON customers;
CREATE POLICY "Allow authenticated users to update customers" ON customers
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Create policies for authenticated users to delete customers
DROP POLICY IF EXISTS "Allow authenticated users to delete customers" ON customers;
CREATE POLICY "Allow authenticated users to delete customers" ON customers
  FOR DELETE USING (auth.role() = 'authenticated');

-- ============================================================================
-- TRIGGERS FOR UPDATED_AT TIMESTAMP
-- ============================================================================

-- Create trigger for customers updated_at timestamp
DROP TRIGGER IF EXISTS update_customers_updated_at ON customers;
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log completion
DO $$
BEGIN
  RAISE NOTICE 'Customers table migration completed successfully!';
END $$;

