/**
 * Attempt to add user_id column directly using Supabase admin client
 * This may not work if RPC functions aren't set up, but we'll try
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function addUserIdColumn() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Attempting to add user_id column to services table...\n')
    
    // First check if it exists
    const { error: testError } = await supabase
      .from('services')
      .select('user_id')
      .limit(1)
    
    if (!testError || testError.code !== 'PGRST116') {
      console.log('✅ user_id column already exists!\n')
      return
    }
    
    console.log('❌ Column does not exist. Attempting to add it...\n')
    
    // Try using RPC if available (this may not work)
    try {
      const { data, error } = await supabase.rpc('exec_sql', {
        sql: `
          ALTER TABLE services 
          ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
          
          CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
        `
      })
      
      if (error) {
        throw error
      }
      
      console.log('✅ Column added successfully via RPC!\n')
    } catch (rpcError: any) {
      console.log('⚠️  Could not add column via RPC (this is expected)\n')
      console.log('📋 You need to run the SQL migration manually:\n')
      console.log('='.repeat(60))
      console.log(`
-- Run this in Supabase SQL Editor:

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
      console.log('   1. Go to: https://supabase.com/dashboard')
      console.log('   2. Select your project')
      console.log('   3. Go to SQL Editor')
      console.log('   4. Copy and paste the SQL above')
      console.log('   5. Click Run')
      console.log('   6. Then run: npx tsx scripts/fix-orphaned-services.ts\n')
      process.exit(1)
    }
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

addUserIdColumn()

