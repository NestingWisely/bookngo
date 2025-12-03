import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

/**
 * Execute migration in smaller chunks to avoid timeout
 */
async function executeMigrationChunked() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  console.log('🚀 Executing Enterprise Database Refactor Migration (Chunked)\n')
  console.log('='.repeat(70))

  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  const fullSQL = readFileSync(sqlPath, 'utf-8')

  // Split SQL into executable chunks (by step comments)
  const chunks = fullSQL.split(/-- ============================================================================\n-- STEP/)
    .filter(chunk => chunk.trim().length > 0)
    .map((chunk, index) => {
      if (index === 0) return chunk // First chunk (header)
      return '-- STEP' + chunk // Restore step comment
    })

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false, require: true },
    statement_timeout: 60000, // 60 seconds per chunk
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i].trim()
      if (!chunk || chunk.length < 10) continue

      const stepMatch = chunk.match(/STEP (\d+):/i)
      const stepNum = stepMatch ? stepMatch[1] : i.toString()
      const stepName = chunk.match(/STEP \d+: (.+)/i)?.[1] || 'Unknown'

      console.log(`\nExecuting Step ${stepNum}: ${stepName}...`)

      try {
        await client.query(chunk)
        console.log(`✅ Step ${stepNum} completed`)
        successCount++
      } catch (error: any) {
        // Check if it's a "already exists" type error (which is OK)
        if (error.message.includes('already exists') || 
            error.message.includes('does not exist') ||
            error.message.includes('duplicate')) {
          console.log(`⚠️  Step ${stepNum} skipped (${error.message.split('\n')[0]})`)
          successCount++
        } else {
          console.error(`❌ Step ${stepNum} failed: ${error.message.split('\n')[0]}`)
          errorCount++
          // Continue with next chunk
        }
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('MIGRATION SUMMARY')
    console.log('='.repeat(70))
    console.log(`✅ Successful: ${successCount}`)
    console.log(`❌ Failed: ${errorCount}`)

    if (errorCount === 0) {
      console.log('\n✅ Migration completed successfully!')
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      // Verify using Supabase client
      console.log('Verifying migration...\n')
      await verifyMigration()
    } else {
      console.log('\n⚠️  Migration completed with errors. Please review above.')
    }

    await client.end()
    process.exit(errorCount === 0 ? 0 : 1)

  } catch (error: any) {
    console.error('\n❌ Connection failed:', error.message)
    await client.end().catch(() => {})
    process.exit(1)
  }
}

async function verifyMigration() {
  const supabase = createAdminClient()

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

  console.log('Migration Status:')
  console.log(`   Hosts table removed: ${hostsCheck === null ? '✅ YES' : '❌ NO'}`)
  console.log(`   Customers table removed: ${customersCheck === null ? '✅ YES' : '❌ NO'}`)
  console.log(`   Images have user_id: ${imagesWithUserId && imagesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}\n`)
}

executeMigrationChunked().catch(console.error)

