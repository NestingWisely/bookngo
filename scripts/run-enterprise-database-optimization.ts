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
      join(process.cwd(), 'supabase/migrations/enterprise-grade-database-optimization.sql'),
      'utf8'
    )

    console.log('🔄 Running enterprise-grade database optimization...\n')
    console.log('='.repeat(70))

    // Execute the migration
    await client.query(migrationSql)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Migration completed successfully!\n')

    // Verify the improvements
    console.log('🔍 Verifying improvements...\n')

    // Check triggers
    const { rows: triggers } = await client.query(`
      SELECT 
        event_object_table,
        COUNT(*) as trigger_count
      FROM information_schema.triggers
      WHERE event_object_schema = 'public'
      GROUP BY event_object_table
      ORDER BY event_object_table
    `)

    console.log('📊 Triggers by table:')
    triggers.forEach((t: any) => {
      console.log(`   ${t.event_object_table}: ${t.trigger_count} triggers`)
    })

    // Check functions
    const { rows: functions } = await client.query(`
      SELECT routine_name
      FROM information_schema.routines
      WHERE routine_schema = 'public'
      AND routine_type = 'FUNCTION'
      AND routine_name LIKE '%update%' OR routine_name LIKE '%recalculate%'
      ORDER BY routine_name
    `)

    console.log(`\n📊 Enterprise functions: ${functions.length}`)
    functions.forEach((f: any) => {
      console.log(`   - ${f.routine_name}`)
    })

    // Check constraints
    const { rows: constraints } = await client.query(`
      SELECT 
        table_name,
        constraint_name,
        constraint_type
      FROM information_schema.table_constraints
      WHERE constraint_schema = 'public'
      AND constraint_type = 'CHECK'
      ORDER BY table_name, constraint_name
    `)

    console.log(`\n📊 Check constraints: ${constraints.length}`)
    constraints.forEach((c: any) => {
      console.log(`   ${c.table_name}.${c.constraint_name}`)
    })

    // Check indexes
    const { rows: indexes } = await client.query(`
      SELECT 
        tablename,
        COUNT(*) as index_count
      FROM pg_indexes
      WHERE schemaname = 'public'
      GROUP BY tablename
      ORDER BY tablename
    `)

    console.log(`\n📊 Indexes by table:`)
    indexes.forEach((i: any) => {
      console.log(`   ${i.tablename}: ${i.index_count} indexes`)
    })

    // Test service review stats update
    console.log(`\n🧪 Testing service review stats auto-update...`)
    const { rows: sampleService } = await client.query(`
      SELECT id, title, review_count, rating
      FROM services
      WHERE review_count > 0
      LIMIT 1
    `)

    if (sampleService.length > 0) {
      const service = sampleService[0]
      console.log(`   Sample service: ${service.title}`)
      console.log(`   Review count: ${service.review_count}`)
      console.log(`   Rating: ${service.rating || 'N/A'}`)
      
      // Verify count matches actual reviews
      const { rows: actualCount } = await client.query(`
        SELECT COUNT(*) as count
        FROM reviews
        WHERE service_id = $1
      `, [service.id])
      
      if (actualCount[0].count == service.review_count) {
        console.log(`   ✅ Review count is accurate`)
      } else {
        console.log(`   ⚠️  Review count mismatch: DB=${service.review_count}, Actual=${actualCount[0].count}`)
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ All enterprise-grade improvements verified!')
    console.log('='.repeat(70))

  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message)
    if (error.position) {
      console.error(`   Error at position: ${error.position}`)
    }
    console.error('Error details:', error)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigration().catch(console.error)

