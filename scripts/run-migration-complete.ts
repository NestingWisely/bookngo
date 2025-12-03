/**
 * Complete migration script using Supabase as source of truth
 * 1. Checks if user_id column exists
 * 2. If not, provides instructions to add it
 * 3. Once column exists, runs data migration
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function runCompleteMigration() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Complete Migration: Add user_id to Services\n')
    console.log('='.repeat(70))
    
    // Step 1: Check if column exists using Supabase as source of truth
    console.log('\nStep 1: Checking if user_id column exists (using Supabase)...')
    const { data: testData, error: testError } = await supabase
      .from('services')
      .select('*')
      .limit(1)
    
    if (testError) {
      console.error('❌ Error connecting to Supabase:', testError.message)
      process.exit(1)
    }
    
    if (!testData || testData.length === 0) {
      console.error('❌ No data in services table')
      process.exit(1)
    }
    
    const hasUserIdColumn = 'user_id' in testData[0]
    
    if (!hasUserIdColumn) {
      console.log('❌ user_id column does NOT exist\n')
      console.log('⚠️  SQL Migration Required\n')
      console.log('='.repeat(70))
      console.log('INSTRUCTIONS: Run SQL in Supabase Dashboard')
      console.log('='.repeat(70))
      console.log('\n1. Go to: https://supabase.com/dashboard')
      console.log('2. Select your project')
      console.log('3. Navigate to SQL Editor')
      console.log('4. Copy and paste the SQL below:\n')
      console.log('='.repeat(70))
      console.log(readFileSync(
        join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
        'utf-8'
      ))
      console.log('='.repeat(70))
      console.log('\n5. Click "Run" to execute')
      console.log('6. Wait 10-30 seconds for PostgREST cache to refresh')
      console.log('7. Run this script again: npx tsx scripts/run-migration-complete.ts\n')
      process.exit(1)
    }
    
    console.log('✅ user_id column exists\n')
    
    // Step 2: Run data migration
    console.log('Step 2: Running data migration to link services to users...\n')
    
    // Import and run the data migration
    const { migrateServicesToUserOwnership } = await import('./migrate-services-to-user-ownership')
    await migrateServicesToUserOwnership()
    
    console.log('\n✅ Complete migration finished!\n')
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

runCompleteMigration()

