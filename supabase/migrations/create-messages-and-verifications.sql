-- ============================================================================
-- ENTERPRISE-GRADE MESSAGES AND VERIFICATIONS TABLES
-- Creates conversations, messages, and user_verifications tables
-- All data will come from Supabase - NO MOCK DATA
-- ============================================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CONVERSATIONS TABLE
-- Groups messages between users (e.g., customer and service provider)
-- ============================================================================
CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  participant_one_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_two_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id UUID REFERENCES services(id) ON DELETE SET NULL,
  last_message_at TIMESTAMP WITH TIME ZONE,
  last_message_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_conversation UNIQUE (participant_one_id, participant_two_id, service_id),
  CONSTRAINT different_participants CHECK (participant_one_id != participant_two_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_conversations_participant_one ON conversations(participant_one_id);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_two ON conversations(participant_two_id);
CREATE INDEX IF NOT EXISTS idx_conversations_service_id ON conversations(service_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at ON conversations(last_message_at DESC);

-- ============================================================================
-- MESSAGES TABLE
-- Individual messages within conversations
-- ============================================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT valid_recipient CHECK (sender_id != recipient_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read) WHERE is_read = FALSE;

-- ============================================================================
-- USER_VERIFICATIONS TABLE
-- Tracks verification badges and status for users
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verification_type TEXT NOT NULL CHECK (verification_type IN (
    'identity',
    'email',
    'phone',
    'background-check',
    'professional',
    'insurance',
    'licensed',
    'vetted',
    'response-time',
    'location'
  )),
  is_verified BOOLEAN DEFAULT FALSE,
  verified_at TIMESTAMP WITH TIME ZONE,
  verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
  verification_data JSONB, -- Store additional verification metadata
  expires_at TIMESTAMP WITH TIME ZONE, -- For time-limited verifications
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_user_verification UNIQUE (user_id, verification_type)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_verifications_user_id ON user_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_verifications_type ON user_verifications(verification_type);
CREATE INDEX IF NOT EXISTS idx_user_verifications_is_verified ON user_verifications(is_verified) WHERE is_verified = TRUE;
CREATE INDEX IF NOT EXISTS idx_user_verifications_expires_at ON user_verifications(expires_at) WHERE expires_at IS NOT NULL;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Function to update conversation's last_message_at and last_message_id
CREATE OR REPLACE FUNCTION update_conversation_last_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET 
    last_message_at = NEW.created_at,
    last_message_id = NEW.id,
    updated_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update conversation when a new message is created
CREATE TRIGGER trigger_update_conversation_last_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_last_message;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to update updated_at timestamp
CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at
  BEFORE UPDATE ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_verifications_updated_at
  BEFORE UPDATE ON user_verifications
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_verifications ENABLE ROW LEVEL SECURITY;

-- Conversations: Users can see conversations they're part of
CREATE POLICY "Users can view their own conversations"
  ON conversations FOR SELECT
  USING (
    participant_one_id = auth.uid() OR 
    participant_two_id = auth.uid()
  );

CREATE POLICY "Users can create conversations"
  ON conversations FOR INSERT
  WITH CHECK (
    participant_one_id = auth.uid() OR 
    participant_two_id = auth.uid()
  );

CREATE POLICY "Users can update their own conversations"
  ON conversations FOR UPDATE
  USING (
    participant_one_id = auth.uid() OR 
    participant_two_id = auth.uid()
  );

-- Messages: Users can see messages in conversations they're part of
CREATE POLICY "Users can view messages in their conversations"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations
      WHERE conversations.id = messages.conversation_id
      AND (
        conversations.participant_one_id = auth.uid() OR
        conversations.participant_two_id = auth.uid()
      )
    )
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  WITH CHECK (sender_id = auth.uid());

CREATE POLICY "Users can update their own sent messages"
  ON messages FOR UPDATE
  USING (sender_id = auth.uid());

CREATE POLICY "Users can mark their received messages as read"
  ON messages FOR UPDATE
  USING (recipient_id = auth.uid());

-- User Verifications: Public read access, authenticated write access
CREATE POLICY "Public can view user verifications"
  ON user_verifications FOR SELECT
  USING (is_verified = TRUE);

CREATE POLICY "Users can view their own verifications"
  ON user_verifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all verifications"
  ON user_verifications FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- ============================================================================
-- HELPER FUNCTIONS FOR CALCULATING METRICS
-- ============================================================================

-- Function to calculate average response time for a user (in hours)
CREATE OR REPLACE FUNCTION calculate_user_response_time(p_user_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  avg_hours NUMERIC;
BEGIN
  SELECT COALESCE(
    AVG(
      EXTRACT(EPOCH FROM (response.created_at - original.created_at)) / 3600
    ),
    0
  ) INTO avg_hours
  FROM messages original
  INNER JOIN messages response ON 
    response.conversation_id = original.conversation_id
    AND response.sender_id = p_user_id
    AND response.recipient_id = original.sender_id
    AND response.created_at > original.created_at
    AND response.created_at <= original.created_at + INTERVAL '7 days'
  WHERE original.recipient_id = p_user_id
    AND original.sender_id != p_user_id
    AND NOT EXISTS (
      SELECT 1 FROM messages earlier_response
      WHERE earlier_response.conversation_id = original.conversation_id
        AND earlier_response.sender_id = p_user_id
        AND earlier_response.created_at > original.created_at
        AND earlier_response.created_at < response.created_at
    );
  
  RETURN COALESCE(avg_hours, 0);
END;
$$ LANGUAGE plpgsql;

-- Function to calculate response rate for a user (percentage)
CREATE OR REPLACE FUNCTION calculate_user_response_rate(p_user_id UUID)
RETURNS NUMERIC AS $$
DECLARE
  total_messages INTEGER;
  responded_messages INTEGER;
  response_rate NUMERIC;
BEGIN
  -- Count total messages received by user
  SELECT COUNT(*) INTO total_messages
  FROM messages
  WHERE recipient_id = p_user_id
    AND sender_id != p_user_id;
  
  -- Count messages that were responded to (within 7 days)
  SELECT COUNT(DISTINCT original.id) INTO responded_messages
  FROM messages original
  WHERE original.recipient_id = p_user_id
    AND original.sender_id != p_user_id
    AND EXISTS (
      SELECT 1 FROM messages response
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
$$ LANGUAGE plpgsql;

