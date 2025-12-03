-- ============================================================================
-- ENTERPRISE-GRADE DATABASE OPTIMIZATION
-- Comprehensive improvements for all tables:
-- - Automatic updated_at triggers
-- - Computed field maintenance (review_count, etc.)
-- - Data validation constraints
-- - Performance indexes
-- - Foreign key optimizations
-- - Data integrity checks
-- ============================================================================

-- Ensure UUID extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ENTERPRISE FUNCTION: Universal updated_at trigger
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- ============================================================================
-- SERVICES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_services_updated_at ON public.services;
CREATE TRIGGER update_services_updated_at 
  BEFORE UPDATE ON public.services 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add constraint: price must be positive
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'services_price_positive'
  ) THEN
    ALTER TABLE public.services
    ADD CONSTRAINT services_price_positive 
    CHECK (price IS NULL OR price >= 0);
  END IF;
END $$;

-- Add constraint: rating must be between 0 and 5
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'services_rating_range'
  ) THEN
    ALTER TABLE public.services
    ADD CONSTRAINT services_rating_range 
    CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5));
  END IF;
END $$;

-- Add constraint: review_count must be non-negative
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'services_review_count_non_negative'
  ) THEN
    ALTER TABLE public.services
    ADD CONSTRAINT services_review_count_non_negative 
    CHECK (review_count IS NULL OR review_count >= 0);
  END IF;
END $$;

-- Function to update service review_count
CREATE OR REPLACE FUNCTION update_service_review_count(service_uuid UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE services 
  SET review_count = (
    SELECT COUNT(*)::INTEGER
    FROM reviews
    WHERE service_id = service_uuid
  )
  WHERE id = service_uuid;
END;
$$ LANGUAGE 'plpgsql';

-- Function to update service rating (average of all reviews)
CREATE OR REPLACE FUNCTION update_service_rating(service_uuid UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE services 
  SET rating = (
    SELECT ROUND(AVG(rating)::NUMERIC, 2)
    FROM reviews
    WHERE service_id = service_uuid
  )
  WHERE id = service_uuid;
END;
$$ LANGUAGE 'plpgsql';

-- Function to update both review_count and rating
CREATE OR REPLACE FUNCTION update_service_review_stats(service_uuid UUID)
RETURNS VOID AS $$
BEGIN
  PERFORM update_service_review_count(service_uuid);
  PERFORM update_service_rating(service_uuid);
END;
$$ LANGUAGE 'plpgsql';

-- Trigger to auto-update service review_count and rating when reviews change
CREATE OR REPLACE FUNCTION update_service_stats_on_review_change()
RETURNS TRIGGER AS $$
DECLARE
  service_id_val UUID;
BEGIN
  -- Determine which service to update
  IF TG_OP = 'INSERT' THEN
    service_id_val := NEW.service_id;
  ELSIF TG_OP = 'UPDATE' THEN
    -- Update both old and new service if category changed
    IF OLD.service_id IS DISTINCT FROM NEW.service_id THEN
      PERFORM update_service_review_stats(OLD.service_id);
      service_id_val := NEW.service_id;
    ELSE
      service_id_val := NEW.service_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    service_id_val := OLD.service_id;
  END IF;
  
  -- Update the service stats
  IF service_id_val IS NOT NULL THEN
    PERFORM update_service_review_stats(service_id_val);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE 'plpgsql';

-- Create triggers for review changes
DROP TRIGGER IF EXISTS update_service_stats_on_review_insert ON public.reviews;
DROP TRIGGER IF EXISTS update_service_stats_on_review_update ON public.reviews;
DROP TRIGGER IF EXISTS update_service_stats_on_review_delete ON public.reviews;

CREATE TRIGGER update_service_stats_on_review_insert
  AFTER INSERT ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_service_stats_on_review_change();

CREATE TRIGGER update_service_stats_on_review_update
  AFTER UPDATE OF rating, service_id ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_service_stats_on_review_change();

CREATE TRIGGER update_service_stats_on_review_delete
  AFTER DELETE ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_service_stats_on_review_change();

-- Function to recalculate all service review stats
CREATE OR REPLACE FUNCTION recalculate_all_service_review_stats()
RETURNS TABLE(
  service_id UUID,
  service_title TEXT,
  old_review_count INTEGER,
  new_review_count INTEGER,
  old_rating NUMERIC,
  new_rating NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH service_updates AS (
    UPDATE services s
    SET 
      review_count = (
        SELECT COUNT(*)::INTEGER
        FROM reviews r
        WHERE r.service_id = s.id
      ),
      rating = (
        SELECT ROUND(AVG(rating)::NUMERIC, 2)
        FROM reviews r
        WHERE r.service_id = s.id
      )
    RETURNING 
      s.id,
      s.title,
      s.review_count AS new_review_count,
      s.rating AS new_rating
  )
  SELECT 
    su.id,
    su.title,
    NULL::INTEGER AS old_review_count,
    su.new_review_count,
    NULL::NUMERIC AS old_rating,
    su.new_rating
  FROM service_updates su;
END;
$$ LANGUAGE 'plpgsql';

-- ============================================================================
-- REVIEWS TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_reviews_updated_at ON public.reviews;
CREATE TRIGGER update_reviews_updated_at 
  BEFORE UPDATE ON public.reviews 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add constraint: rating must be between 1 and 5
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'reviews_rating_range'
  ) THEN
    ALTER TABLE public.reviews
    ADD CONSTRAINT reviews_rating_range 
    CHECK (rating >= 1 AND rating <= 5);
  END IF;
END $$;

-- Add index on rating for filtering
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON public.reviews(rating) 
WHERE rating IS NOT NULL;

-- Add index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_reviews_created_at_desc ON public.reviews(created_at DESC);

-- Composite index for common queries (service_id + created_at)
CREATE INDEX IF NOT EXISTS idx_reviews_service_created ON public.reviews(service_id, created_at DESC);

-- Composite index for user reviews
CREATE INDEX IF NOT EXISTS idx_reviews_user_created ON public.reviews(user_id, created_at DESC) 
WHERE user_id IS NOT NULL;

-- ============================================================================
-- IMAGES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_images_updated_at ON public.images;
CREATE TRIGGER update_images_updated_at 
  BEFORE UPDATE ON public.images 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add constraint: dimensions must be positive
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'images_dimensions_positive'
  ) THEN
    ALTER TABLE public.images
    ADD CONSTRAINT images_dimensions_positive 
    CHECK (
      (width IS NULL OR width > 0) AND
      (height IS NULL OR height > 0) AND
      (size_bytes IS NULL OR size_bytes >= 0)
    );
  END IF;
END $$;

-- Add index on url for lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_images_url_unique_lookup ON public.images(url) 
WHERE url IS NOT NULL;

-- ============================================================================
-- USERS TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON public.users 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add index on email for lookups (if not exists)
CREATE INDEX IF NOT EXISTS idx_users_email_lookup ON public.users(email) 
WHERE email IS NOT NULL;

-- Composite index for name searches
CREATE INDEX IF NOT EXISTS idx_users_name_search ON public.users(first_name, last_name);

-- ============================================================================
-- PROFILES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Check if profiles table exists and add trigger
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'profiles'
  ) THEN
    DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
    CREATE TRIGGER update_profiles_updated_at 
      BEFORE UPDATE ON public.profiles 
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- ============================================================================
-- SERVICE_PACKAGES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_service_packages_updated_at ON public.service_packages;
CREATE TRIGGER update_service_packages_updated_at 
  BEFORE UPDATE ON public.service_packages 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add constraint: price must be positive
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'service_packages_price_positive'
  ) THEN
    ALTER TABLE public.service_packages
    ADD CONSTRAINT service_packages_price_positive 
    CHECK (price >= 0);
  END IF;
END $$;

-- Composite index for service package lookups
CREATE INDEX IF NOT EXISTS idx_service_packages_service_price ON public.service_packages(service_id, price);

-- ============================================================================
-- QUALIFICATIONS TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_qualifications_updated_at ON public.qualifications;
CREATE TRIGGER update_qualifications_updated_at 
  BEFORE UPDATE ON public.qualifications 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Composite index for user qualifications
CREATE INDEX IF NOT EXISTS idx_qualifications_user_type ON public.qualifications(user_id, type) 
WHERE user_id IS NOT NULL;

-- ============================================================================
-- SERVICE_PORTFOLIO_IMAGES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
    AND table_name = 'service_portfolio_images'
  ) THEN
    -- Add updated_at if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'service_portfolio_images'
      AND column_name = 'updated_at'
    ) THEN
      ALTER TABLE public.service_portfolio_images
      ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Add trigger
    DROP TRIGGER IF EXISTS update_service_portfolio_images_updated_at ON public.service_portfolio_images;
    CREATE TRIGGER update_service_portfolio_images_updated_at 
      BEFORE UPDATE ON public.service_portfolio_images 
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- Composite index for portfolio image ordering
CREATE INDEX IF NOT EXISTS idx_portfolio_images_service_order ON public.service_portfolio_images(service_id, display_order);

-- ============================================================================
-- CONVERSATIONS TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_conversations_updated_at ON public.conversations;
CREATE TRIGGER update_conversations_updated_at 
  BEFORE UPDATE ON public.conversations 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add constraint: participants must be different
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'conversations_different_participants'
  ) THEN
    ALTER TABLE public.conversations
    ADD CONSTRAINT conversations_different_participants 
    CHECK (participant_one_id != participant_two_id);
  END IF;
END $$;

-- Composite index for participant lookups
CREATE INDEX IF NOT EXISTS idx_conversations_participants ON public.conversations(participant_one_id, participant_two_id);

-- Index for last_message_at sorting
CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at ON public.conversations(last_message_at DESC NULLS LAST);

-- ============================================================================
-- MESSAGES TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_messages_updated_at ON public.messages;
CREATE TRIGGER update_messages_updated_at 
  BEFORE UPDATE ON public.messages 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to update conversation last_message_at
CREATE OR REPLACE FUNCTION update_conversation_last_message_at()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET last_message_at = NOW()
  WHERE id = NEW.conversation_id;
  
  RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- Trigger to update conversation timestamp on new message
DROP TRIGGER IF EXISTS update_conversation_on_message ON public.messages;
CREATE TRIGGER update_conversation_on_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_last_message_at();

-- Index for message ordering
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created ON public.messages(conversation_id, created_at DESC);

-- Index for sender lookups
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id) 
WHERE sender_id IS NOT NULL;

-- ============================================================================
-- USER_VERIFICATIONS TABLE: Enterprise-Grade Improvements
-- ============================================================================

-- Ensure updated_at trigger exists
DROP TRIGGER IF EXISTS update_user_verifications_updated_at ON public.user_verifications;
CREATE TRIGGER update_user_verifications_updated_at 
  BEFORE UPDATE ON public.user_verifications 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Composite index for active verifications
CREATE INDEX IF NOT EXISTS idx_user_verifications_user_active ON public.user_verifications(user_id, is_verified, expires_at) 
WHERE is_verified = true;

-- ============================================================================
-- PERFORMANCE OPTIMIZATIONS: Additional Indexes
-- ============================================================================

-- Services table: Index for category filtering
CREATE INDEX IF NOT EXISTS idx_services_category_rating ON public.services(category_id, rating DESC NULLS LAST) 
WHERE category_id IS NOT NULL;

-- Services table: Index for location searches (requires pg_trgm extension)
-- Note: pg_trgm extension may not be available, so we use a regular index instead
CREATE INDEX IF NOT EXISTS idx_services_location_search ON public.services(location) 
WHERE location IS NOT NULL;

-- Services table: Index for price range queries
CREATE INDEX IF NOT EXISTS idx_services_price ON public.services(price) 
WHERE price IS NOT NULL;

-- Services table: Index for user_id lookups
CREATE INDEX IF NOT EXISTS idx_services_user_id ON public.services(user_id) 
WHERE user_id IS NOT NULL;

-- ============================================================================
-- DATA INTEGRITY: Foreign Key Cascades
-- ============================================================================

-- Ensure proper CASCADE behavior for service deletions
-- (This is already set, but we verify it's correct)
DO $$
BEGIN
  -- Check if service_packages has CASCADE
  IF EXISTS (
    SELECT 1 FROM information_schema.referential_constraints rc
    JOIN information_schema.table_constraints tc 
      ON rc.constraint_name = tc.constraint_name
    WHERE tc.constraint_name = 'service_packages_service_id_fkey'
    AND rc.delete_rule != 'CASCADE'
  ) THEN
    RAISE NOTICE 'service_packages foreign key should use CASCADE';
  END IF;
END $$;

-- ============================================================================
-- INITIALIZE: Recalculate all computed fields
-- ============================================================================

DO $$
DECLARE
  rec RECORD;
BEGIN
  -- Recalculate all service review stats
  PERFORM recalculate_all_service_review_stats();
  RAISE NOTICE 'Recalculated all service review stats';
  
  -- Recalculate all category counts (using existing function)
  PERFORM recalculate_all_category_counts();
  RAISE NOTICE 'Recalculated all category counts';
END $$;

-- ============================================================================
-- VERIFICATION: Display summary
-- ============================================================================

DO $$
DECLARE
  total_tables INTEGER;
  tables_with_triggers INTEGER;
  total_indexes INTEGER;
  total_constraints INTEGER;
BEGIN
  -- Count tables
  SELECT COUNT(*) INTO total_tables
  FROM information_schema.tables
  WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE';
  
  -- Count tables with updated_at triggers
  SELECT COUNT(DISTINCT event_object_table) INTO tables_with_triggers
  FROM information_schema.triggers
  WHERE event_object_schema = 'public'
  AND trigger_name LIKE '%updated_at%';
  
  -- Count indexes
  SELECT COUNT(*) INTO total_indexes
  FROM pg_indexes
  WHERE schemaname = 'public';
  
  -- Count check constraints
  SELECT COUNT(*) INTO total_constraints
  FROM information_schema.table_constraints
  WHERE constraint_schema = 'public'
  AND constraint_type = 'CHECK';
  
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Enterprise-Grade Database Status:';
  RAISE NOTICE '  Total tables: %', total_tables;
  RAISE NOTICE '  Tables with updated_at triggers: %', tables_with_triggers;
  RAISE NOTICE '  Total indexes: %', total_indexes;
  RAISE NOTICE '  Check constraints: %', total_constraints;
  RAISE NOTICE '========================================';
END $$;

