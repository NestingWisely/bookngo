/**
 * Check users using direct SQL query instead of PostgREST
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkUsersDirect() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD')
    process.exit(1)
  }

  try {
    const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
    const connectionString = `postgresql://postgres:${encodeURIComponent(SUPABASE_PASSWORD)}@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`

    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

    const client = new Client({
      connectionString,
      ssl: { rejectUnauthorized: false },
    })

    await client.connect()
    console.log('✅ Connected to database\n')

    // Get all auth.users
    const authUsersResult = await client.query(`
      SELECT id, email, raw_user_meta_data, created_at
      FROM auth.users
      ORDER BY created_at DESC
    `)

    console.log(`📊 Total auth.users: ${authUsersResult.rows.length}\n`)

    // Get all public.users IDs using direct SQL
    const publicUsersResult = await client.query(`
      SELECT id, email
      FROM public.users
      ORDER BY created_at DESC
    `)

    const publicUserIds = new Set(publicUsersResult.rows.map((u: any) => u.id))
    const publicUserEmails = new Set(publicUsersResult.rows.map((u: any) => u.email?.toLowerCase()))

    console.log(`📊 Total public.users: ${publicUsersResult.rows.length}\n`)

    // Find missing users
    const missingUsers = authUsersResult.rows.filter(
      (authUser: any) => !publicUserIds.has(authUser.id)
    )

    if (missingUsers.length === 0) {
      console.log('✅ All auth.users have corresponding public.users records!\n')
    } else {
      console.log(`⚠️  Found ${missingUsers.length} auth.users without public.users records:\n`)
      
      let foundByEmail = 0
      missingUsers.slice(0, 10).forEach((user: any, index: number) => {
        const existsByEmail = publicUserEmails.has(user.email?.toLowerCase())
        console.log(`${index + 1}. ${user.email}`)
        console.log(`   ID: ${user.id}`)
        console.log(`   Missing by ID: ✓`)
        console.log(`   Exists by email: ${existsByEmail ? '✓ (ID mismatch!)' : '✗'}`)
        console.log('')
        if (existsByEmail) foundByEmail++
      })

      if (missingUsers.length > 10) {
        console.log(`   ... and ${missingUsers.length - 10} more\n`)
      }

      if (foundByEmail > 0) {
        console.log(`\n⚠️  ${foundByEmail} users exist with different IDs (email matches but ID doesn't)`)
      }
    }

    await client.end()

  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkUsersDirect()
  .then(() => {
    console.log('✅ Check complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

