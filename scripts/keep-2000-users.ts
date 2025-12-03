import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function keep2000Users() {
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
    console.log('🗑️  DELETING USERS (KEEPING FIRST 2000)\n')

    // Get before count
    const beforeCount = await client.query('SELECT COUNT(*) as count FROM public.users')
    const before = parseInt(beforeCount.rows[0].count)
    console.log(`Before: ${before.toLocaleString()} users\n`)

    if (before <= 2000) {
      console.log('✅ Already have 2000 or fewer users. No deletion needed.')
      await client.end()
      return
    }

    // Delete users keeping only first 2000
    console.log('Deleting users (keeping first 2000 by id)...\n')
    const deleteResult = await client.query(`
      DELETE FROM public.users
      WHERE id NOT IN (
        SELECT id
        FROM (
          SELECT 
            id,
            ROW_NUMBER() OVER (ORDER BY id) as rn
          FROM public.users
        ) ranked
        WHERE rn <= 2000
      )
    `)

    const deleted = deleteResult.rowCount || 0
    console.log(`✅ Deleted ${deleted.toLocaleString()} users\n`)

    // Get after count
    const afterCount = await client.query('SELECT COUNT(*) as count FROM public.users')
    const after = parseInt(afterCount.rows[0].count)
    console.log(`After: ${after.toLocaleString()} users`)
    console.log(`\n✅ Complete! Kept ${after.toLocaleString()} users`)

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    if (error.message.includes('foreign key') || error.message.includes('violates foreign key')) {
      console.error('\n⚠️  Foreign key constraint error. Some users may be referenced by other tables.')
      console.error('   You may need to delete related records first (services, reviews, etc.)')
    }
    await client.end()
    process.exit(1)
  }
}

keep2000Users()

