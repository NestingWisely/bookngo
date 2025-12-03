-- ============================================================================
-- FIX FUNCTION SEARCH_PATH SECURITY ISSUES
-- Addresses Supabase linting warnings for function_search_path_mutable
-- Sets explicit search_path on all functions to prevent search path injection
-- ============================================================================

-- ============================================================================
-- FIX: update_updated_at_column function
-- Security: Set explicit search_path to prevent search path injection attacks
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.update_updated_at_column() IS 
'Safely updates the updated_at timestamp column. Uses explicit search_path to prevent security vulnerabilities.';

-- ============================================================================
-- FIX: update_conversation_last_message function
-- Security: Set explicit search_path to prevent search path injection attacks
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_conversation_last_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.conversations
  SET 
    last_message_at = NEW.created_at,
    last_message_id = NEW.id,
    updated_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.update_conversation_last_message() IS 
'Safely updates conversation last_message fields when a new message is created. Uses explicit search_path to prevent security vulnerabilities.';

-- ============================================================================
-- FIX: calculate_user_response_time function
-- Security: Set explicit search_path to prevent search path injection attacks
-- ============================================================================

CREATE OR REPLACE FUNCTION public.calculate_user_response_time(p_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  avg_hours NUMERIC;
BEGIN
  SELECT COALESCE(
    AVG(
      EXTRACT(EPOCH FROM (response.created_at - original.created_at)) / 3600
    ),
    0
  ) INTO avg_hours
  FROM public.messages original
  INNER JOIN public.messages response ON 
    response.conversation_id = original.conversation_id
    AND response.sender_id = p_user_id
    AND response.recipient_id = original.sender_id
    AND response.created_at > original.created_at
    AND response.created_at <= original.created_at + INTERVAL '7 days'
  WHERE original.recipient_id = p_user_id
    AND original.sender_id != p_user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.messages earlier_response
      WHERE earlier_response.conversation_id = original.conversation_id
        AND earlier_response.sender_id = p_user_id
        AND earlier_response.created_at > original.created_at
        AND earlier_response.created_at < response.created_at
    );
  
  RETURN COALESCE(avg_hours, 0);
END;
$$;

COMMENT ON FUNCTION public.calculate_user_response_time(UUID) IS 
'Calculates average user response time in hours. Uses explicit search_path to prevent security vulnerabilities.';

-- ============================================================================
-- FIX: calculate_user_response_rate function
-- Security: Set explicit search_path to prevent search path injection attacks
-- ============================================================================

CREATE OR REPLACE FUNCTION public.calculate_user_response_rate(p_user_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  total_messages INTEGER;
  responded_messages INTEGER;
  response_rate NUMERIC;
BEGIN
  -- Count total messages received by user
  SELECT COUNT(*) INTO total_messages
  FROM public.messages
  WHERE recipient_id = p_user_id
    AND sender_id != p_user_id;
  
  -- Count messages that were responded to (within 7 days)
  SELECT COUNT(DISTINCT original.id) INTO responded_messages
  FROM public.messages original
  WHERE original.recipient_id = p_user_id
    AND original.sender_id != p_user_id
    AND EXISTS (
      SELECT 1 FROM public.messages response
      WHERE response.conversation_id = original.conversation_id
        AND response.sender_id = p_user_id
        AND response.recipient_id = original.sender_id
        AND response.created_at > original.created_at
        AND response.created_at <= original.created_at + INTERVAL '7 days'
    );
  
  -- Calculate response rate
  IF total_messages > 0 THEN
    response_rate := (responded_messages::NUMERIC / total_messages::NUMERIC) * 100;
  ELSE
    response_rate := 0;
  END IF;
  
  RETURN COALESCE(response_rate, 0);
END;
$$;

COMMENT ON FUNCTION public.calculate_user_response_rate(UUID) IS 
'Calculates user response rate as a percentage. Uses explicit search_path to prevent security vulnerabilities.';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE 'Function search_path security fixes applied successfully!';
  RAISE NOTICE 'All 4 functions now have explicit search_path set to prevent search path injection attacks.';
END $$;

