import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkActiveConnections() {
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
    console.log('🔌 ACTIVE CONNECTIONS & PROCESSES\n')

    // Check active connections
    const connections = await client.query(`
      SELECT 
        COUNT(*) as total_connections,
        COUNT(*) FILTER (WHERE state = 'active') as active_queries,
        COUNT(*) FILTER (WHERE state = 'idle') as idle_connections,
        COUNT(*) FILTER (WHERE state = 'idle in transaction') as idle_in_transaction
      FROM pg_stat_activity
      WHERE datname = current_database()
    `)

    console.log('📊 Connection Status:')
    const conn = connections.rows[0]
    console.log(`  Total connections: ${conn.total_connections}`)
    console.log(`  Active queries: ${conn.active_queries}`)
    console.log(`  Idle connections: ${conn.idle_connections}`)
    console.log(`  Idle in transaction: ${conn.idle_in_transaction}`)

    // Check long-running queries
    console.log('\n⏱️  Long-running queries (> 1 minute):')
    const longQueries = await client.query(`
      SELECT 
        pid,
        now() - pg_stat_activity.query_start AS duration,
        state,
        query
      FROM pg_stat_activity
      WHERE (now() - pg_stat_activity.query_start) > interval '1 minute'
        AND datname = current_database()
        AND state != 'idle'
      ORDER BY duration DESC
      LIMIT 10
    `)

    if (longQueries.rows.length === 0) {
      console.log('  ✅ No long-running queries')
    } else {
      for (const row of longQueries.rows) {
        const query = row.query.substring(0, 100) + (row.query.length > 100 ? '...' : '')
        console.log(`  PID ${row.pid}: ${row.duration} - ${row.state}`)
        console.log(`    Query: ${query}`)
      }
    }

    // Check database locks
    console.log('\n🔒 Database Locks:')
    const locks = await client.query(`
      SELECT 
        COUNT(*) as total_locks,
        COUNT(*) FILTER (WHERE locktype = 'relation') as relation_locks,
        COUNT(*) FILTER (WHERE locktype = 'transactionid') as transaction_locks
      FROM pg_locks
    `)

    const lock = locks.rows[0]
    console.log(`  Total locks: ${lock.total_locks}`)
    console.log(`  Relation locks: ${lock.relation_locks}`)
    console.log(`  Transaction locks: ${lock.transaction_locks}`)

    // Check table bloat
    console.log('\n📈 Table Bloat (wasted space):')
    const bloat = await client.query(`
      SELECT 
        schemaname,
        tablename,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS total_size,
        pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
        pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename) - pg_relation_size(schemaname||'.'||tablename)) AS indexes_size
      FROM pg_tables
      WHERE schemaname = 'public'
      ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC
      LIMIT 10
    `)

    for (const row of bloat.rows) {
      console.log(`  ${row.tablename.padEnd(30)} | Total: ${row.total_size.padEnd(10)} | Table: ${row.table_size.padEnd(10)} | Indexes: ${row.indexes_size}`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('💡 RECOMMENDATIONS:\n')
    console.log('1. If you have many idle connections, close unused database clients')
    console.log('2. If there are long-running queries, cancel them if not needed')
    console.log('3. Check Supabase Dashboard > Settings > Database for connection limits')
    console.log('4. Consider running VACUUM ANALYZE to reclaim space from deleted rows')
    console.log('5. Check your application code for connection leaks')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

checkActiveConnections()

