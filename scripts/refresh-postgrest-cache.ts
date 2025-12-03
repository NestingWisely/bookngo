/**
 * Refresh PostgREST schema cache
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function refreshCache() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD')
    process.exit(1)
  }

  try {
    const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
    const connectionStrings = [
      `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`,
      `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require`,
      `postgresql://postgres:${encodeURIComponent(SUPABASE_PASSWORD)}@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`
    ]

    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

    let lastError: Error | null = null

    for (const connectionString of connectionStrings) {
      const client = new Client({
        connectionString,
        ssl: { rejectUnauthorized: false },
      })

      try {
        await client.connect()
        console.log('✅ Connected to database\n')

        console.log('🔄 Refreshing PostgREST schema cache...\n')
        
        // Notify PostgREST to reload schema
        await client.query(`NOTIFY pgrst, 'reload schema'`)
        
        console.log('✅ PostgREST notified to reload schema\n')

        await client.end()
        console.log('⏳ Waiting 10 seconds for cache refresh...\n')
        await new Promise(resolve => setTimeout(resolve, 10000))
        
        console.log('✅ Cache refresh complete!')
        return

      } catch (error: any) {
        lastError = error
        try {
          await client.end()
        } catch {}
        
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
          continue
        } else {
          throw error
        }
      }
    }

    throw lastError || new Error('All connection attempts failed')

  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

refreshCache()
  .then(() => {
    console.log('✅ Script complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

