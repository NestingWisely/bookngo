import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function executeMigrationFull() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  console.log('🚀 Executing Enterprise Database Refactor Migration\n')
  console.log('='.repeat(70))
  console.log('⚠️  This may take 2-3 minutes. Please wait...\n')

  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  const fullSQL = readFileSync(sqlPath, 'utf-8')

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false, require: true },
    statement_timeout: 300000, // 5 minutes
    query_timeout: 300000,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('Executing migration (this may take a while)...\n')

    try {
      await client.query(fullSQL)
      console.log('✅ Migration executed successfully!\n')
      
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      // Verify using Supabase client
      console.log('Verifying migration...\n')
      await verifyMigration()
      
      await client.end()
      process.exit(0)

    } catch (error: any) {
      console.error('❌ Migration failed:', error.message)
      console.error('\nError details:', error)
      
      // Check if it's a timeout
      if (error.message.includes('timeout')) {
        console.log('\n⚠️  Migration timed out. This is a large migration.')
        console.log('   The migration may have partially completed.')
        console.log('   Please check Supabase Dashboard to verify state.\n')
      }
      
      await client.end()
      process.exit(1)
    }

  } catch (error: any) {
    console.error('\n❌ Connection failed:', error.message)
    try {
      await client.end()
    } catch {}
    process.exit(1)
  }
}

async function verifyMigration() {
  const supabase = createAdminClient()

  try {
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

    console.log('Migration Verification:')
    console.log(`   Hosts table removed: ${hostsCheck === null ? '✅ YES' : '❌ NO'}`)
    console.log(`   Customers table removed: ${customersCheck === null ? '✅ YES' : '❌ NO'}`)
    console.log(`   Images have user_id: ${imagesWithUserId && imagesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}`)
    console.log(`   Services have user_id: ${servicesWithUserId && servicesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}\n`)

    if (hostsCheck === null && customersCheck === null) {
      console.log('✅ Migration completed successfully!\n')
    } else {
      console.log('⚠️  Migration may be incomplete. Some tables still exist.\n')
    }
  } catch (error: any) {
    console.log('⚠️  Verification error (may need more time for cache refresh):', error.message)
  }
}

executeMigrationFull().catch(console.error)

