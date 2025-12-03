import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function runMigration() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    console.log('='.repeat(70))
    console.log('🚀 RUNNING MESSAGES AND VERIFICATIONS MIGRATION\n')

    // Execute SQL statements one by one
    const statements = [
      // Enable extension
      `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`,

      // Ensure role column exists in users table
      `DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = 'users' 
          AND column_name = 'role'
        ) THEN
          ALTER TABLE users 
          ADD COLUMN role TEXT CHECK (role IN ('admin', 'user', 'host')) DEFAULT 'user';
          CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        END IF;
      END $$;`,

      // Create conversations table
      `CREATE TABLE IF NOT EXISTS conversations (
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
      );`,

      // Create messages table
      `CREATE TABLE IF NOT EXISTS messages (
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
      );`,

      // Create user_verifications table
      `CREATE TABLE IF NOT EXISTS user_verifications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        verification_type TEXT NOT NULL CHECK (verification_type IN (
          'identity', 'email', 'phone', 'background-check', 'professional',
          'insurance', 'licensed', 'vetted', 'response-time', 'location'
        )),
        is_verified BOOLEAN DEFAULT FALSE,
        verified_at TIMESTAMP WITH TIME ZONE,
        verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
        verification_data JSONB,
        expires_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        CONSTRAINT unique_user_verification UNIQUE (user_id, verification_type)
      );`,

      // Create indexes
      `CREATE INDEX IF NOT EXISTS idx_conversations_participant_one ON conversations(participant_one_id);`,
      `CREATE INDEX IF NOT EXISTS idx_conversations_participant_two ON conversations(participant_two_id);`,
      `CREATE INDEX IF NOT EXISTS idx_conversations_service_id ON conversations(service_id);`,
      `CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at ON conversations(last_message_at DESC);`,
      `CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);`,
      `CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);`,
      `CREATE INDEX IF NOT EXISTS idx_messages_recipient_id ON messages(recipient_id);`,
      `CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);`,
      `CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read) WHERE is_read = FALSE;`,
      `CREATE INDEX IF NOT EXISTS idx_user_verifications_user_id ON user_verifications(user_id);`,
      `CREATE INDEX IF NOT EXISTS idx_user_verifications_type ON user_verifications(verification_type);`,
      `CREATE INDEX IF NOT EXISTS idx_user_verifications_is_verified ON user_verifications(is_verified) WHERE is_verified = TRUE;`,
      `CREATE INDEX IF NOT EXISTS idx_user_verifications_expires_at ON user_verifications(expires_at) WHERE expires_at IS NOT NULL;`,

      // Create functions
      `CREATE OR REPLACE FUNCTION update_conversation_last_message()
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
       $$ LANGUAGE plpgsql;`,

      `CREATE OR REPLACE FUNCTION update_updated_at_column()
       RETURNS TRIGGER AS $$
       BEGIN
         NEW.updated_at = NOW();
         RETURN NEW;
       END;
       $$ LANGUAGE plpgsql;`,

      `CREATE OR REPLACE FUNCTION calculate_user_response_time(p_user_id UUID)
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
       $$ LANGUAGE plpgsql;`,

      `CREATE OR REPLACE FUNCTION calculate_user_response_rate(p_user_id UUID)
       RETURNS NUMERIC AS $$
       DECLARE
         total_messages INTEGER;
         responded_messages INTEGER;
         response_rate NUMERIC;
       BEGIN
         SELECT COUNT(*) INTO total_messages
         FROM messages
         WHERE recipient_id = p_user_id
           AND sender_id != p_user_id;
         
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
         
         IF total_messages > 0 THEN
           response_rate := (responded_messages::NUMERIC / total_messages::NUMERIC) * 100;
         ELSE
           response_rate := 0;
         END IF;
         
         RETURN COALESCE(response_rate, 0);
       END;
       $$ LANGUAGE plpgsql;`,

      // Create triggers
      `DROP TRIGGER IF EXISTS trigger_update_conversation_last_message ON messages;`,
      `CREATE TRIGGER trigger_update_conversation_last_message
       AFTER INSERT ON messages
       FOR EACH ROW
       EXECUTE FUNCTION update_conversation_last_message();`,

      `DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;`,
      `CREATE TRIGGER update_conversations_updated_at
       BEFORE UPDATE ON conversations
       FOR EACH ROW
       EXECUTE FUNCTION update_updated_at_column();`,

      `DROP TRIGGER IF EXISTS update_messages_updated_at ON messages;`,
      `CREATE TRIGGER update_messages_updated_at
       BEFORE UPDATE ON messages
       FOR EACH ROW
       EXECUTE FUNCTION update_updated_at_column();`,

      `DROP TRIGGER IF EXISTS update_user_verifications_updated_at ON user_verifications;`,
      `CREATE TRIGGER update_user_verifications_updated_at
       BEFORE UPDATE ON user_verifications
       FOR EACH ROW
       EXECUTE FUNCTION update_updated_at_column();`,

      // Enable RLS
      `ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;`,
      `ALTER TABLE messages ENABLE ROW LEVEL SECURITY;`,
      `ALTER TABLE user_verifications ENABLE ROW LEVEL SECURITY;`,

      // Create RLS policies (drop existing first)
      `DROP POLICY IF EXISTS "Users can view their own conversations" ON conversations;`,
      `CREATE POLICY "Users can view their own conversations"
       ON conversations FOR SELECT
       USING (
         participant_one_id = auth.uid() OR 
         participant_two_id = auth.uid()
       );`,

      `DROP POLICY IF EXISTS "Users can create conversations" ON conversations;`,
      `CREATE POLICY "Users can create conversations"
       ON conversations FOR INSERT
       WITH CHECK (
         participant_one_id = auth.uid() OR 
         participant_two_id = auth.uid()
       );`,

      `DROP POLICY IF EXISTS "Users can update their own conversations" ON conversations;`,
      `CREATE POLICY "Users can update their own conversations"
       ON conversations FOR UPDATE
       USING (
         participant_one_id = auth.uid() OR 
         participant_two_id = auth.uid()
       );`,

      `DROP POLICY IF EXISTS "Users can view messages in their conversations" ON messages;`,
      `CREATE POLICY "Users can view messages in their conversations"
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
       );`,

      `DROP POLICY IF EXISTS "Users can send messages" ON messages;`,
      `CREATE POLICY "Users can send messages"
       ON messages FOR INSERT
       WITH CHECK (sender_id = auth.uid());`,

      `DROP POLICY IF EXISTS "Users can update their own sent messages" ON messages;`,
      `CREATE POLICY "Users can update their own sent messages"
       ON messages FOR UPDATE
       USING (sender_id = auth.uid());`,

      `DROP POLICY IF EXISTS "Users can mark their received messages as read" ON messages;`,
      `CREATE POLICY "Users can mark their received messages as read"
       ON messages FOR UPDATE
       USING (recipient_id = auth.uid());`,

      `DROP POLICY IF EXISTS "Public can view user verifications" ON user_verifications;`,
      `CREATE POLICY "Public can view user verifications"
       ON user_verifications FOR SELECT
       USING (is_verified = TRUE);`,

      `DROP POLICY IF EXISTS "Users can view their own verifications" ON user_verifications;`,
      `CREATE POLICY "Users can view their own verifications"
       ON user_verifications FOR SELECT
       USING (user_id = auth.uid());`,

      `DROP POLICY IF EXISTS "Admins can manage all verifications" ON user_verifications;`,
      `CREATE POLICY "Admins can manage all verifications"
       ON user_verifications FOR ALL
       USING (
         EXISTS (
           SELECT 1 FROM users
           WHERE users.id = auth.uid()
           AND COALESCE(users.role, 'user') = 'admin'
         )
       );`,
    ]

    await client.query('BEGIN')

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      try {
        await client.query(statement)
        console.log(`✅ [${i + 1}/${statements.length}] Executed statement`)
      } catch (error: any) {
        // Ignore "already exists" errors
        if (
          error.message.includes('already exists') ||
          error.message.includes('duplicate') ||
          (error.message.includes('relation') && error.message.includes('already exists'))
        ) {
          console.log(`⚠️  [${i + 1}/${statements.length}] Already exists, skipping`)
        } else {
          throw error
        }
      }
    }

    await client.query('COMMIT')

    console.log('\n✅ Migration completed successfully!')
    console.log('   - conversations table created')
    console.log('   - messages table created')
    console.log('   - user_verifications table created')
    console.log('   - Helper functions created')
    console.log('   - RLS policies configured')
    console.log('\n' + '='.repeat(70))
  } catch (error: any) {
    await client.query('ROLLBACK').catch(() => {})
    console.error('❌ Error during migration:', error.message)
    console.error(error.stack)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigration().catch(console.error)

