/**
 * Verify and add user_id column to services table if it doesn't exist
 * This script checks if the column exists and provides SQL to run if needed
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function verifyAndAddUserIdColumn() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔍 Verifying user_id column in services table...\n')
    
    // Try to select user_id to see if it exists
    const { error: testError } = await supabase
      .from('services')
      .select('user_id')
      .limit(1)
    
    if (testError) {
      if (testError.code === 'PGRST116' || testError.message.includes('does not exist')) {
        console.log('❌ user_id column does NOT exist in services table\n')
        console.log('⚠️  You need to run the SQL migration first.\n')
        console.log('📋 SQL to run in Supabase SQL Editor:')
        console.log('='.repeat(60))
        console.log(`
-- Migration: Add user_id column to services table for user ownership
-- This allows service providers to login and edit their listings

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE services 
    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
    
    RAISE NOTICE 'user_id column added to services table';
  ELSE
    RAISE NOTICE 'user_id column already exists in services table';
  END IF;
END $$;
        `)
        console.log('='.repeat(60))
        console.log('\n📝 Steps:')
        console.log('   1. Go to your Supabase project dashboard')
        console.log('   2. Navigate to SQL Editor')
        console.log('   3. Copy and paste the SQL above')
        console.log('   4. Click Run')
        console.log('   5. Then run: npx tsx scripts/fix-orphaned-services.ts\n')
        process.exit(1)
      } else {
        console.error('❌ Unexpected error:', testError.message)
        process.exit(1)
      }
    } else {
      console.log('✅ user_id column EXISTS in services table\n')
      console.log('✅ You can proceed with running the fix script:')
      console.log('   npx tsx scripts/fix-orphaned-services.ts\n')
      
      // Check how many services have user_id
      const { count: withUserId } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .not('user_id', 'is', null)
      
      const { count: total } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
      
      console.log(`📊 Current status:`)
      console.log(`   Total services: ${total || 0}`)
      console.log(`   Services with user_id: ${withUserId || 0}`)
      console.log(`   Orphaned services: ${(total || 0) - (withUserId || 0)}\n`)
    }
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

verifyAndAddUserIdColumn()

