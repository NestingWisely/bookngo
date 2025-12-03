import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function refactorToEnterpriseDB() {
  const supabase = createAdminClient()
  
  console.log('🔧 Enterprise-Grade Database Refactor\n')
  console.log('='.repeat(70))
  
  // Step 1: Verify users table exists and has data
  console.log('\nStep 1: Verifying users table...')
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, email, first_name, last_name')
    .limit(10)
  
  if (usersError) {
    console.error('❌ Error:', usersError.message)
    process.exit(1)
  }
  
  console.log(`✅ Found users in public.users table`)
  if (users && users.length > 0) {
    console.log(`   Sample: ${users[0].first_name} ${users[0].last_name} (${users[0].email})`)
  }
  
  // Step 2: Check current state
  console.log('\nStep 2: Checking current database state...')
  
  const { count: servicesCount } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
  
  const { count: reviewsCount } = await supabase
    .from('reviews')
    .select('*', { count: 'exact', head: true })
  
  const { count: usersCount } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true })
  
  // Check if hosts table exists
  const { data: hostsCheck } = await supabase
    .from('hosts')
    .select('id')
    .limit(1)
  
  const { data: customersCheck } = await supabase
    .from('customers')
    .select('id')
    .limit(1)
  
  console.log(`   Services: ${servicesCount || 0}`)
  console.log(`   Reviews: ${reviewsCount || 0}`)
  console.log(`   Users: ${usersCount || 0}`)
  console.log(`   Hosts table exists: ${hostsCheck !== null ? '✅ YES' : '❌ NO'}`)
  console.log(`   Customers table exists: ${customersCheck !== null ? '✅ YES' : '❌ NO'}`)
  
  // Step 3: Check if migration has been run
  console.log('\nStep 3: Checking migration status...')
  
  const { data: servicesWithUserId } = await supabase
    .from('services')
    .select('id, user_id')
    .not('user_id', 'is', null)
    .limit(1)
  
  const { data: imagesWithUserId } = await supabase
    .from('images')
    .select('id, user_id')
    .not('user_id', 'is', null)
    .limit(1)
  
  console.log(`   Services with user_id: ${servicesWithUserId && servicesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}`)
  console.log(`   Images with user_id: ${imagesWithUserId && imagesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}`)
  
  // Step 4: Display migration instructions
  console.log('\n' + '='.repeat(70))
  console.log('📋 MIGRATION INSTRUCTIONS')
  console.log('='.repeat(70))
  console.log('\n1. Go to Supabase Dashboard > SQL Editor')
  console.log('2. Copy and paste the SQL from: supabase/migrations/refactor-to-enterprise-db.sql')
  console.log('3. Click "Run" to execute the migration')
  console.log('4. Wait 10-30 seconds for PostgREST cache refresh')
  console.log('5. Run this script again to verify: npx tsx scripts/refactor-to-enterprise-db.ts')
  console.log('\n' + '='.repeat(70))
  
  // Show SQL file location
  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  console.log('\n📄 SQL Migration File:')
  console.log(`   ${sqlPath}\n`)
  
  console.log('✅ Ready to proceed with migration!\n')
}

refactorToEnterpriseDB().catch(console.error)

