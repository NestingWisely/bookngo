/**
 * Verify users count using direct SQL
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function verifyCount() {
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

        // Count auth.users
        const authCountResult = await client.query('SELECT COUNT(*) as count FROM auth.users')
        const authCount = parseInt(authCountResult.rows[0].count)
        
        // Count public.users directly
        const publicCountResult = await client.query('SELECT COUNT(*) as count FROM public.users')
        const publicCount = parseInt(publicCountResult.rows[0].count)
        
        // Count missing users (auth.users not in public.users)
        const missingResult = await client.query(`
          SELECT COUNT(*) as count
          FROM auth.users au
          LEFT JOIN public.users pu ON au.id = pu.id
          WHERE pu.id IS NULL
        `)
        const missingCount = parseInt(missingResult.rows[0].count)

        console.log(`📊 Direct SQL Query Results:`)
        console.log(`   auth.users: ${authCount}`)
        console.log(`   public.users: ${publicCount}`)
        console.log(`   Missing: ${missingCount}\n`)

        // Check one specific missing user ID
        const testUserId = '7bd3476a-c905-4d90-a1fc-207171491922'
        const userCheckResult = await client.query(
          'SELECT id, email, first_name, last_name FROM public.users WHERE id = $1',
          [testUserId]
        )
        
        if (userCheckResult.rows.length > 0) {
          console.log(`✅ Test user EXISTS in database:`)
          console.log(`   ${userCheckResult.rows[0].email}`)
          console.log(`   ID: ${userCheckResult.rows[0].id}\n`)
          console.log(`⚠️  User exists in database but PostgREST can't see it!`)
          console.log(`   This is a PostgREST cache/RLS issue.\n`)
        } else {
          console.log(`❌ Test user NOT FOUND in database`)
          console.log(`   User truly doesn't exist.\n`)
        }

        await client.end()
        return

      } catch (error: any) {
        lastError = error
        try {
          await client.end()
        } catch {}
        
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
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

verifyCount()
  .then(() => {
    console.log('✅ Check complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

