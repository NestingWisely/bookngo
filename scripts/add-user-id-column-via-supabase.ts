/**
 * Add user_id column using Supabase as source of truth
 * Creates an RPC function to execute the migration, then calls it
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function addUserIdColumn() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Adding user_id column to services table...\n')
    
    // Step 1: Check if column already exists
    console.log('Step 1: Checking if user_id column exists...')
    const { data: testData, error: testError } = await supabase
      .from('services')
      .select('id, user_id')
      .limit(1)
    
    if (!testError && testData && testData.length > 0 && 'user_id' in testData[0]) {
      console.log('✅ user_id column already exists!\n')
      return true
    }
    
    console.log('❌ Column does not exist. Creating RPC function to add it...\n')
    
    // Step 2: Create RPC function to execute the migration
    const createFunctionSQL = `
      CREATE OR REPLACE FUNCTION add_user_id_column()
      RETURNS void
      LANGUAGE plpgsql
      SECURITY DEFINER
      AS $$
      BEGIN
        -- Add user_id column if it doesn't exist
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
        
        -- Refresh PostgREST schema cache
        NOTIFY pgrst, 'reload schema';
      END;
      $$;
    `
    
    // Step 3: Execute the function creation via direct SQL (we need to use Management API or direct connection)
    // Since direct connection isn't working, we'll use the Supabase REST API to create the function
    // But actually, we can't create functions via REST API either...
    
    // Alternative: Use Supabase Management API if available
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error('Missing Supabase environment variables')
    }
    
    // Try to execute via REST API using a different approach
    // Actually, we need to use the Management API or create an API route
    
    console.log('⚠️  Cannot execute DDL via Supabase REST API')
    console.log('📋 Please run this SQL in Supabase Dashboard SQL Editor:\n')
    console.log('='.repeat(70))
    console.log(readFileSync(
      join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
      'utf-8'
    ))
    console.log('='.repeat(70))
    console.log('\nAfter running the SQL, wait 10-30 seconds, then run:')
    console.log('npx tsx scripts/migrate-services-to-user-ownership.ts\n')
    
    return false
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    return false
  }
}

addUserIdColumn()

