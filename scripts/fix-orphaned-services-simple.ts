/**
 * Simple script using Supabase as source of truth
 * 1. Checks actual schema using Supabase client
 * 2. If column missing, shows SQL to run
 * 3. Once column exists, runs data migration automatically
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function fixOrphanedServices() {
  const supabase = createAdminClient()
  
  console.log('🔧 Fixing Orphaned Services (Using Supabase as Source of Truth)\n')
  console.log('='.repeat(70))
  
  // Step 1: Check actual schema using Supabase
  console.log('\nStep 1: Checking services table schema...')
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .limit(1)
  
  if (error) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
  
  if (!data || data.length === 0) {
    console.error('❌ No data in services table')
    process.exit(1)
  }
  
  const columns = Object.keys(data[0])
  const hasUserId = 'user_id' in data[0]
  
  console.log(`Found ${columns.length} columns in services table`)
  console.log(`Has user_id column: ${hasUserId ? '✅ YES' : '❌ NO'}\n`)
  
  if (!hasUserId) {
    console.log('='.repeat(70))
    console.log('SQL MIGRATION REQUIRED')
    console.log('='.repeat(70))
    console.log('\nRun this SQL in Supabase Dashboard > SQL Editor:\n')
    console.log(readFileSync(
      join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
      'utf-8'
    ))
    console.log('\n' + '='.repeat(70))
    console.log('\nAfter running the SQL, wait 10-30 seconds, then run:')
    console.log('npx tsx scripts/fix-orphaned-services-simple.ts\n')
    process.exit(1)
  }
  
  // Step 2: Column exists, run data migration
  console.log('✅ user_id column exists\n')
  console.log('Step 2: Running data migration...\n')
  
  // Import and run data migration
  const { migrateServicesToUserOwnership } = await import('./migrate-services-to-user-ownership')
  await migrateServicesToUserOwnership()
}

fixOrphanedServices().catch(console.error)

