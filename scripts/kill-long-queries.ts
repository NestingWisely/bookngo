import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function killLongQueries() {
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
    console.log('🔍 CHECKING FOR LONG-RUNNING QUERIES\n')

    // Find all active queries (except our own)
    const activeQueries = await client.query(`
      SELECT 
        pid,
        now() - pg_stat_activity.query_start AS duration,
        state,
        usename,
        application_name,
        query
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND pid != pg_backend_pid()
        AND state != 'idle'
      ORDER BY duration DESC
    `)

    if (activeQueries.rows.length === 0) {
      console.log('✅ No active queries found\n')
    } else {
      console.log(`Found ${activeQueries.rows.length} active query/queries:\n`)
      
      for (const row of activeQueries.rows) {
        const duration = row.duration
        const query = row.query.substring(0, 150) + (row.query.length > 150 ? '...' : '')
        
        console.log(`PID: ${row.pid}`)
        console.log(`  Duration: ${duration}`)
        console.log(`  State: ${row.state}`)
        console.log(`  User: ${row.usename}`)
        console.log(`  App: ${row.application_name || 'N/A'}`)
        console.log(`  Query: ${query}`)
        console.log('')
      }

      // Ask to kill queries running longer than 30 seconds
      const longQueries = activeQueries.rows.filter(q => {
        const duration = q.duration
        return duration && duration > '00:00:30'
      })

      if (longQueries.length > 0) {
        console.log(`\n⚠️  Found ${longQueries.length} query/queries running longer than 30 seconds\n`)
        console.log('Terminating long-running queries...\n')

        for (const query of longQueries) {
          try {
            await client.query(`SELECT pg_terminate_backend(${query.pid})`)
            console.log(`✅ Terminated PID ${query.pid} (was running for ${query.duration})`)
          } catch (e: any) {
            console.log(`⚠️  Could not terminate PID ${query.pid}: ${e.message}`)
          }
        }
      }
    }

    // Check for idle in transaction
    console.log('\n' + '='.repeat(70))
    console.log('🔍 CHECKING FOR IDLE IN TRANSACTION\n')

    const idleInTransaction = await client.query(`
      SELECT 
        pid,
        now() - pg_stat_activity.query_start AS duration,
        state,
        query
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND pid != pg_backend_pid()
        AND state = 'idle in transaction'
      ORDER BY duration DESC
    `)

    if (idleInTransaction.rows.length === 0) {
      console.log('✅ No idle in transaction connections\n')
    } else {
      console.log(`Found ${idleInTransaction.rows.length} idle in transaction connection(s):\n`)
      
      for (const row of idleInTransaction.rows) {
        console.log(`PID: ${row.pid} - Duration: ${row.duration}`)
        try {
          await client.query(`SELECT pg_terminate_backend(${row.pid})`)
          console.log(`✅ Terminated idle transaction PID ${row.pid}`)
        } catch (e: any) {
          console.log(`⚠️  Could not terminate PID ${row.pid}: ${e.message}`)
        }
      }
    }

    // Final status
    console.log('\n' + '='.repeat(70))
    const finalStatus = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE state = 'active') as active,
        COUNT(*) FILTER (WHERE state = 'idle') as idle,
        COUNT(*) FILTER (WHERE state = 'idle in transaction') as idle_in_transaction
      FROM pg_stat_activity
      WHERE datname = current_database()
    `)

    const status = finalStatus.rows[0]
    console.log('📊 FINAL STATUS:')
    console.log(`  Total connections: ${status.total}`)
    console.log(`  Active: ${status.active}`)
    console.log(`  Idle: ${status.idle}`)
    console.log(`  Idle in transaction: ${status.idle_in_transaction}`)
    console.log('\n✅ Cleanup complete!')
    console.log('\n💡 CPU usage should decrease now. Wait 5-10 minutes for Supabase metrics to update.')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

killLongQueries()

