import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function keep6000Services() {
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
    console.log('🗑️  DELETING SERVICES (KEEPING FIRST 6000)\n')

    // Get before count
    const beforeCount = await client.query('SELECT COUNT(*) as count FROM public.services')
    const before = parseInt(beforeCount.rows[0].count)
    console.log(`Before: ${before.toLocaleString()} services\n`)

    if (before <= 6000) {
      console.log('✅ Already have 6000 or fewer services. No deletion needed.')
      await client.end()
      return
    }

    // Delete services keeping only first 6000
    console.log('Deleting services (keeping first 6000 by id)...\n')
    const deleteResult = await client.query(`
      DELETE FROM public.services
      WHERE id NOT IN (
        SELECT id
        FROM (
          SELECT 
            id,
            ROW_NUMBER() OVER (ORDER BY id) as rn
          FROM public.services
        ) ranked
        WHERE rn <= 6000
      )
    `)

    const deleted = deleteResult.rowCount || 0
    console.log(`✅ Deleted ${deleted.toLocaleString()} services\n`)

    // Get after count
    const afterCount = await client.query('SELECT COUNT(*) as count FROM public.services')
    const after = parseInt(afterCount.rows[0].count)
    console.log(`After: ${after.toLocaleString()} services`)
    console.log(`\n✅ Complete! Kept ${after.toLocaleString()} services`)

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

keep6000Services()

