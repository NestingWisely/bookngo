import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkDBResources() {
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
    console.log('='.repeat(70))
    console.log('📊 DATABASE RESOURCE ANALYSIS\n')

    // Check table sizes and row counts
    const tableStats = await client.query(`
      SELECT 
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
        pg_total_relation_size(schemaname||'.'||tablename) AS size_bytes,
        (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = schemaname AND table_name = tablename) as column_count
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      LIMIT 20
    `)

    console.log('📦 TOP 20 TABLES BY SIZE:\n')
    for (const row of tableStats.rows) {
      const { tablename, size, size_bytes } = row
      
      // Get row count for each table
      let rowCount = 0
      try {
        const countResult = await client.query(`SELECT COUNT(*) as count FROM public."${tablename}"`)
        rowCount = parseInt(countResult.rows[0].count) || 0
      } catch (e) {
        rowCount = -1 // Error getting count
      }
      
      const sizeMB = (size_bytes / 1024 / 1024).toFixed(2)
      console.log(`  ${tablename.padEnd(30)} | ${size.padEnd(10)} | ${rowCount.toLocaleString().padStart(12)} rows | ${sizeMB} MB`)
    }

    // Check reviews table specifically
    console.log('\n' + '='.repeat(70))
    console.log('🔍 REVIEWS TABLE STATUS:\n')
    
    try {
      const reviewsCount = await client.query('SELECT COUNT(*) as count FROM public.reviews')
      const reviewsSize = await client.query(`
        SELECT pg_size_pretty(pg_total_relation_size('public.reviews')) as size,
               pg_total_relation_size('public.reviews') as size_bytes
      `)
      
      console.log(`  Total rows: ${parseInt(reviewsCount.rows[0].count).toLocaleString()}`)
      console.log(`  Table size: ${reviewsSize.rows[0].size}`)
      console.log(`  Size in MB: ${(reviewsSize.rows[0].size_bytes / 1024 / 1024).toFixed(2)} MB`)
    } catch (e: any) {
      console.log(`  ⚠️  Error checking reviews: ${e.message}`)
    }

    // Check total database size
    console.log('\n' + '='.repeat(70))
    console.log('💾 TOTAL DATABASE SIZE:\n')
    
    const dbSize = await client.query(`
      SELECT 
        pg_size_pretty(pg_database_size(current_database())) as size,
        pg_database_size(current_database()) as size_bytes
    `)
    
    const totalMB = (dbSize.rows[0].size_bytes / 1024 / 1024).toFixed(2)
    const totalGB = (dbSize.rows[0].size_bytes / 1024 / 1024 / 1024).toFixed(2)
    
    console.log(`  Total database size: ${dbSize.rows[0].size}`)
    console.log(`  Total in MB: ${totalMB} MB`)
    console.log(`  Total in GB: ${totalGB} GB`)

    // Check for large indexes
    console.log('\n' + '='.repeat(70))
    console.log('📇 LARGE INDEXES:\n')
    
    const largeIndexes = await client.query(`
      SELECT 
        schemaname,
        tablename,
        indexname,
        pg_size_pretty(pg_relation_size(indexrelid)) AS index_size,
        pg_relation_size(indexrelid) AS size_bytes
      FROM pg_stat_user_indexes
      WHERE schemaname = 'public'
      ORDER BY pg_relation_size(indexrelid) DESC
      LIMIT 10
    `)
    
    for (const row of largeIndexes.rows) {
      const sizeMB = (row.size_bytes / 1024 / 1024).toFixed(2)
      console.log(`  ${row.indexname.padEnd(40)} | ${row.index_size.padEnd(10)} | ${sizeMB} MB`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Analysis complete\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

checkDBResources()

