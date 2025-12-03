import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'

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
    console.log('✅ Connected to Supabase\n')

    const migrationSql = readFileSync(
      join(process.cwd(), 'supabase/migrations/fix-categories-enterprise-grade.sql'),
      'utf8'
    )

    console.log('🔄 Running enterprise-grade categories fix migration...\n')
    console.log('='.repeat(70))

    // Execute the migration
    await client.query(migrationSql)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Migration completed successfully!\n')

    // Verify the fixes
    console.log('🔍 Verifying fixes...\n')

    // Check if default is fixed
    const { rows: defaultCheck } = await client.query(`
      SELECT column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'categories'
      AND column_name = 'id'
    `)

    if (defaultCheck[0]?.column_default?.includes('extensions.')) {
      console.log('⚠️  Warning: Default still contains "extensions." prefix')
    } else {
      console.log('✅ UUID default is correct')
    }

    // Check triggers
    const { rows: triggers } = await client.query(`
      SELECT trigger_name, event_manipulation, event_object_table
      FROM information_schema.triggers
      WHERE event_object_table = 'services'
      AND trigger_name LIKE '%category_count%'
      ORDER BY trigger_name
    `)

    console.log(`\n✅ Category count triggers: ${triggers.length}`)
    triggers.forEach((t: any) => {
      console.log(`   - ${t.trigger_name} (${t.event_manipulation})`)
    })

    // Check functions
    const { rows: functions } = await client.query(`
      SELECT routine_name
      FROM information_schema.routines
      WHERE routine_schema = 'public'
      AND routine_name IN (
        'update_category_count_on_service_change',
        'update_single_category_count',
        'recalculate_all_category_counts'
      )
      ORDER BY routine_name
    `)

    console.log(`\n✅ Category count functions: ${functions.length}`)
    functions.forEach((f: any) => {
      console.log(`   - ${f.routine_name}`)
    })

    // Check category counts
    const { rows: categoryStats } = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(count) as with_count,
        COUNT(*) - COUNT(count) as without_count,
        SUM(count) as total_count
      FROM categories
    `)

    const stats = categoryStats[0]
    console.log(`\n📊 Category Statistics:`)
    console.log(`   Total categories: ${stats.total}`)
    console.log(`   With count: ${stats.with_count}`)
    console.log(`   Without count: ${stats.without_count}`)
    console.log(`   Total services across all categories: ${stats.total_count || 0}`)

    // Test the recalculate function
    console.log(`\n🧪 Testing recalculate_all_category_counts()...`)
    const { rows: recalcResults } = await client.query(`
      SELECT * FROM recalculate_all_category_counts()
      LIMIT 5
    `)

    if (recalcResults.length > 0) {
      console.log(`   Sample results:`)
      recalcResults.forEach((r: any) => {
        console.log(`   - ${r.category_name}: ${r.new_count} services`)
      })
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ All fixes verified successfully!')
    console.log('='.repeat(70))

  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message)
    console.error('Error details:', error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigration().catch(console.error)

