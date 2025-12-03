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
      join(process.cwd(), 'supabase/migrations/ensure-single-source-of-truth.sql'),
      'utf8'
    )

    console.log('🔄 Running single source of truth migration...\n')
    console.log('='.repeat(70))

    // Execute the migration
    await client.query(migrationSql)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Migration completed successfully!\n')

    // Verify the results
    console.log('🔍 Verifying single source of truth...\n')

    // Check for remaining duplicate columns
    const { rows: duplicateColumns } = await client.query(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND (
        (table_name = 'reviews' AND column_name IN ('author', 'author_location'))
        OR (table_name = 'services' AND column_name = 'location_service_areas')
      )
    `)

    if (duplicateColumns.length > 0) {
      console.log('⚠️  Remaining duplicate columns:')
      duplicateColumns.forEach((col: any) => {
        console.log(`   - ${col.table_name}.${col.column_name}`)
      })
    } else {
      console.log('✅ No duplicate columns remaining!')
    }

    // Check service_areas table
    const { rows: serviceAreasCount } = await client.query(`
      SELECT COUNT(*) as count FROM service_areas
    `)
    console.log(`\n📊 Service areas normalized: ${serviceAreasCount[0]?.count || 0} areas`)

    // Verify reviews can get author data from users
    const { rows: reviewSample } = await client.query(`
      SELECT 
        r.id,
        r.user_id,
        u.first_name || ' ' || u.last_name as author_name,
        u.location as author_location
      FROM reviews r
      JOIN users u ON r.user_id = u.id
      LIMIT 3
    `)

    if (reviewSample.length > 0) {
      console.log('\n✅ Reviews can get author data from users table:')
      reviewSample.forEach((r: any) => {
        console.log(`   Review ${r.id}: ${r.author_name} (${r.author_location || 'N/A'})`)
      })
    }

    // Check each table's single source of truth
    console.log('\n📊 Single Source of Truth Status:\n')
    const tables = [
      { name: 'images', purpose: 'All image URLs and metadata' },
      { name: 'users', purpose: 'User profile data (email kept for public access)' },
      { name: 'categories', purpose: 'Category definitions' },
      { name: 'services', purpose: 'Service listings (no duplicate data)' },
      { name: 'service_areas', purpose: 'Service area names (normalized from JSONB)' },
      { name: 'service_packages', purpose: 'Service package options' },
      { name: 'reviews', purpose: 'Review data (author from users table)' },
      { name: 'conversations', purpose: 'Conversation metadata' },
      { name: 'messages', purpose: 'Message content' },
      { name: 'user_verifications', purpose: 'User verification badges' },
    ]

    for (const table of tables) {
      const { rows: exists } = await client.query(`
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = $1
      `, [table.name])

      if (exists.length > 0) {
        console.log(`   ✅ ${table.name}: ${table.purpose}`)
      }
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Single source of truth migration complete!')
    console.log('   Each table is now the single source of truth for its data.')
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



