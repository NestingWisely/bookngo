import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

/**
 * This script attempts to execute the enterprise database refactor migration
 * 
 * NOTE: Due to Supabase limitations, this may need to be run manually in the Dashboard
 * If this script fails, follow the manual instructions in README_ENTERPRISE_DB_REFACTOR.md
 */
async function executeMigration() {
  const supabase = createAdminClient()
  
  console.log('🚀 Executing Enterprise-Grade Database Refactor Migration\n')
  console.log('='.repeat(70))
  
  // Read SQL migration file
  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  let sqlMigration: string
  
  try {
    sqlMigration = readFileSync(sqlPath, 'utf-8')
    console.log(`✅ Loaded SQL migration from: ${sqlPath}\n`)
  } catch (error: any) {
    console.error('❌ Error reading SQL file:', error.message)
    process.exit(1)
  }
  
  // Try to execute via RPC if available
  console.log('Attempting to execute migration via Supabase RPC...\n')
  
  try {
    // Try exec_sql RPC function (if it exists)
    const { data, error } = await supabase.rpc('exec_sql', {
      query: sqlMigration
    })
    
    if (error) {
      if (error.message.includes('function') || error.message.includes('does not exist')) {
        console.log('⚠️  RPC exec_sql function not available')
        console.log('📋 Manual execution required\n')
        console.log('='.repeat(70))
        console.log('MANUAL MIGRATION INSTRUCTIONS')
        console.log('='.repeat(70))
        console.log('\n1. Go to: https://supabase.com/dashboard')
        console.log('2. Select your project')
        console.log('3. Navigate to: SQL Editor')
        console.log('4. Copy and paste the SQL below:')
        console.log('\n' + '='.repeat(70))
        console.log(sqlMigration)
        console.log('='.repeat(70))
        console.log('\n5. Click "Run" to execute')
        console.log('6. Wait for confirmation')
        console.log('7. Wait 10-30 seconds for PostgREST cache refresh')
        console.log('8. Run verification: npx tsx scripts/refactor-to-enterprise-db.ts\n')
        process.exit(0)
      } else {
        throw error
      }
    }
    
    console.log('✅ Migration executed successfully via RPC!\n')
    console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
    await new Promise(resolve => setTimeout(resolve, 30000))
    
    // Verify migration
    console.log('Verifying migration...\n')
    await verifyMigration()
    
  } catch (error: any) {
    console.error('❌ Error executing migration:', error.message)
    console.log('\n📋 Manual execution required\n')
    console.log('='.repeat(70))
    console.log('MANUAL MIGRATION INSTRUCTIONS')
    console.log('='.repeat(70))
    console.log('\n1. Go to: https://supabase.com/dashboard')
    console.log('2. Select your project')
    console.log('3. Navigate to: SQL Editor')
    console.log('4. Copy and paste the SQL below:')
    console.log('\n' + '='.repeat(70))
    console.log(sqlMigration)
    console.log('='.repeat(70))
    console.log('\n5. Click "Run" to execute')
    console.log('6. Wait for confirmation')
    console.log('7. Wait 10-30 seconds for PostgREST cache refresh')
    console.log('8. Run verification: npx tsx scripts/refactor-to-enterprise-db.ts\n')
    process.exit(1)
  }
}

async function verifyMigration() {
  const supabase = createAdminClient()
  
  console.log('🔍 Verifying migration results...\n')
  
  // Check if hosts table still exists
  const { data: hostsCheck } = await supabase
    .from('hosts')
    .select('id')
    .limit(1)
  
  // Check if customers table still exists
  const { data: customersCheck } = await supabase
    .from('customers')
    .select('id')
    .limit(1)
  
  // Check if images have user_id
  const { data: imagesWithUserId } = await supabase
    .from('images')
    .select('id, user_id')
    .not('user_id', 'is', null)
    .limit(1)
  
  // Check services with user_id
  const { data: servicesWithUserId } = await supabase
    .from('services')
    .select('id, user_id')
    .not('user_id', 'is', null)
    .limit(1)
  
  console.log('Migration Status:')
  console.log(`   Hosts table removed: ${hostsCheck === null ? '✅ YES' : '❌ NO'}`)
  console.log(`   Customers table removed: ${customersCheck === null ? '✅ YES' : '❌ NO'}`)
  console.log(`   Images have user_id: ${imagesWithUserId && imagesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}`)
  console.log(`   Services have user_id: ${servicesWithUserId && servicesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}\n`)
  
  if (hostsCheck === null && customersCheck === null && imagesWithUserId && imagesWithUserId.length > 0) {
    console.log('✅ Migration completed successfully!\n')
  } else {
    console.log('⚠️  Migration may not be complete. Please verify manually.\n')
  }
}

executeMigration().catch(console.error)

