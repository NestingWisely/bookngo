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
      join(process.cwd(), 'supabase/migrations/consolidate-all-images-to-images-table.sql'),
      'utf8'
    )

    console.log('🔄 Running image consolidation migration...\n')
    console.log('='.repeat(70))

    // Execute the migration
    await client.query(migrationSql)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Migration completed successfully!\n')

    // Verify the results
    console.log('🔍 Verifying image consolidation...\n')

    // Check remaining legacy columns
    const { rows: legacyColumns } = await client.query(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND (
        (column_name = 'image' AND data_type IN ('text', 'character varying'))
        OR (column_name = 'avatar_url' AND data_type IN ('text', 'character varying'))
        OR (column_name = 'author_avatar' AND data_type IN ('text', 'character varying'))
      )
      ORDER BY table_name, column_name
    `)

    if (legacyColumns.length > 0) {
      console.log('⚠️  Remaining legacy image columns:')
      legacyColumns.forEach((col: any) => {
        console.log(`   - ${col.table_name}.${col.column_name}`)
      })
    } else {
      console.log('✅ No legacy image columns remaining!')
    }

    // Check image_id columns
    const { rows: imageIdColumns } = await client.query(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND column_name LIKE '%image_id%'
      ORDER BY table_name, column_name
    `)

    console.log(`\n✅ Tables using image_id foreign keys (${imageIdColumns.length}):`)
    imageIdColumns.forEach((col: any) => {
      console.log(`   - ${col.table_name}.${col.column_name}`)
    })

    // Count images in images table
    const { rows: imageCount } = await client.query(`
      SELECT COUNT(*) as count FROM images
    `)
    console.log(`\n📊 Total images in images table: ${imageCount[0]?.count || 0}`)

    // Verify data integrity
    console.log('\n🔍 Data Integrity Check:')
    
    const { rows: servicesCheck } = await client.query(`
      SELECT 
        COUNT(*) FILTER (WHERE image_id IS NOT NULL) as with_image_id,
        COUNT(*) as total
      FROM services
    `)
    console.log(`   Services with image_id: ${servicesCheck[0]?.with_image_id || 0}/${servicesCheck[0]?.total || 0}`)

    const { rows: usersCheck } = await client.query(`
      SELECT 
        COUNT(*) FILTER (WHERE avatar_image_id IS NOT NULL) as with_avatar_id,
        COUNT(*) as total
      FROM users
    `)
    console.log(`   Users with avatar_image_id: ${usersCheck[0]?.with_avatar_id || 0}/${usersCheck[0]?.total || 0}`)

    const { rows: reviewsCheck } = await client.query(`
      SELECT 
        COUNT(*) FILTER (WHERE author_avatar_image_id IS NOT NULL) as with_avatar_id,
        COUNT(*) as total
      FROM reviews
    `)
    console.log(`   Reviews with author_avatar_image_id: ${reviewsCheck[0]?.with_avatar_id || 0}/${reviewsCheck[0]?.total || 0}`)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Image consolidation complete!')
    console.log('   The images table is now the single source of truth for all image data.')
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

