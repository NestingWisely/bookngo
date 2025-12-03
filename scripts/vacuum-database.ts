import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function vacuumDatabase() {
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
    console.log('✅ Connected to database\n')
    console.log('🧹 Running VACUUM ANALYZE to reclaim space...\n')
    console.log('⚠️  This may take a few minutes. Please wait...\n')

    // Run VACUUM ANALYZE on reviews table specifically
    console.log('Vacuuming reviews table...')
    await client.query('VACUUM ANALYZE public.reviews')
    console.log('✅ Reviews table vacuumed\n')

    // Run VACUUM ANALYZE on all tables
    console.log('Vacuuming all tables...')
    await client.query('VACUUM ANALYZE')
    console.log('✅ All tables vacuumed\n')

    // Check new database size
    const dbSize = await client.query(`
      SELECT 
        pg_size_pretty(pg_database_size(current_database())) as size,
        pg_database_size(current_database()) as size_bytes
    `)
    
    const totalMB = (dbSize.rows[0].size_bytes / 1024 / 1024).toFixed(2)
    console.log(`📊 New database size: ${dbSize.rows[0].size} (${totalMB} MB)\n`)
    console.log('✅ VACUUM complete!')
    console.log('\n💡 Note: Supabase usage metrics may take 5-10 minutes to update')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

vacuumDatabase()

