import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function deleteReviewsBatched() {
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
    statement_timeout: 0, // No timeout
    query_timeout: 0,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    // Try TRUNCATE first (fastest for deleting all rows)
    console.log('Attempting TRUNCATE (fastest method)...')
    try {
      await client.query('TRUNCATE TABLE public.reviews CASCADE')
      console.log('✅ TRUNCATE successful - all reviews deleted!\n')
      await client.end()
      return
    } catch (truncateError: any) {
      console.log(`⚠️  TRUNCATE failed: ${truncateError.message}`)
      console.log('Falling back to DROP TABLE...\n')
    }

    // If TRUNCATE fails, try DROP TABLE
    console.log('Attempting DROP TABLE...')
    try {
      await client.query('DROP TABLE IF EXISTS public.reviews CASCADE')
      console.log('✅ DROP TABLE successful - reviews table deleted!\n')
      await client.end()
      return
    } catch (dropError: any) {
      console.log(`⚠️  DROP TABLE failed: ${dropError.message}`)
      console.log('Falling back to batched DELETE...\n')
    }

    // Last resort: Delete in batches
    console.log('Deleting in batches of 10,000...')
    let totalDeleted = 0
    let batchCount = 0

    while (true) {
      const result = await client.query(`
        DELETE FROM public.reviews 
        WHERE id IN (
          SELECT id FROM public.reviews 
          LIMIT 10000
        )
      `)
      
      const deleted = result.rowCount || 0
      totalDeleted += deleted
      batchCount++
      
      console.log(`Batch ${batchCount}: Deleted ${deleted.toLocaleString()} reviews | Total: ${totalDeleted.toLocaleString()}`)
      
      if (deleted === 0) break
    }

    console.log(`\n✅ Deleted all reviews: ${totalDeleted.toLocaleString()} total`)
    
    // Now drop the table
    await client.query('DROP TABLE IF EXISTS public.reviews CASCADE')
    console.log('✅ Dropped reviews table\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

deleteReviewsBatched()

