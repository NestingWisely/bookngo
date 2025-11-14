-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  image TEXT NOT NULL,
  count INTEGER,
  status TEXT CHECK (status IN ('available', 'coming-soon')),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create services table
CREATE TABLE IF NOT EXISTS services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  image TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  price_unit TEXT NOT NULL CHECK (price_unit IN ('group', 'guest', 'person', 'hour', 'day')),
  rating NUMERIC(3, 2),
  review_count INTEGER DEFAULT 0,
  location TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_services_category_id ON services(category_id);
CREATE INDEX IF NOT EXISTS idx_services_location ON services(location);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_status ON categories(status);

-- Enable Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access
CREATE POLICY "Allow public read access on categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access on services" ON services
  FOR SELECT USING (true);

-- Create policies for authenticated users (for future use)
CREATE POLICY "Allow authenticated users to insert categories" ON categories
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update categories" ON categories
  FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert services" ON services
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update services" ON services
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to update updated_at timestamp
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample categories
INSERT INTO categories (name, slug, image, count, status) VALUES
  ('Photography', 'photography', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=500&fit=crop', 11, 'available'),
  ('Chefs', 'chefs', 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&h=500&fit=crop', 6, 'available'),
  ('Massage', 'massage', 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400&h=500&fit=crop', 1, 'available'),
  ('Training', 'training', 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=500&fit=crop', 1, 'available'),
  ('Makeup', 'makeup', 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400&h=500&fit=crop', 1, 'available'),
  ('Spa treatments', 'spa-treatments', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=400&h=500&fit=crop', 3, 'available'),
  ('Catering', 'catering', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=500&fit=crop', 1, 'available'),
  ('Prepared meals', 'prepared-meals', 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400&h=500&fit=crop', NULL, 'coming-soon'),
  ('Hair', 'hair', 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400&h=500&fit=crop', NULL, 'coming-soon'),
  ('Nails', 'nails', 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400&h=500&fit=crop', NULL, 'coming-soon')
ON CONFLICT (slug) DO NOTHING;

-- Insert sample services (you can add more later)
-- Note: Make sure categories are inserted first
-- INSERT INTO services (title, description, image, price, price_unit, rating, review_count, location, category_id)
-- SELECT 
--   'Sample Service',
--   'Sample description',
--   'https://images.unsplash.com/photo-1234567890?w=400&h=300&fit=crop',
--   100.00,
--   'group',
--   4.5,
--   10,
--   'Baltimore',
--   id
-- FROM categories
-- WHERE slug = 'photography'
-- LIMIT 1;

