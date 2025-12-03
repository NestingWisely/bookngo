import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function verifyProfiles() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD in .env.local')
    process.exit(1)
  }

  // Set environment variable to handle SSL certificate issues
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  const client = new Client({
    connectionString,
    ssl: {
      rejectUnauthorized: false
    }
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    // Check total users
    const usersResult = await client.query('SELECT COUNT(*) as count FROM public.users')
    const userCount = parseInt(usersResult.rows[0].count)
    console.log(`📊 Total users: ${userCount}`)

    // Check total profiles
    const profilesResult = await client.query('SELECT COUNT(*) as count FROM public.profiles')
    const profileCount = parseInt(profilesResult.rows[0].count)
    console.log(`📊 Total profiles: ${profileCount}`)

    // Check users without profiles
    const missingProfilesResult = await client.query(`
      SELECT COUNT(*) as count
      FROM public.users u
      LEFT JOIN public.profiles p ON u.id = p.user_id
      WHERE p.id IS NULL
    `)
    const missingCount = parseInt(missingProfilesResult.rows[0].count)
    console.log(`📊 Users without profiles: ${missingCount}\n`)

    // Get sample users and their profiles
    console.log('🔍 Sample users and their profiles:')
    const sampleResult = await client.query(`
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        p.id as profile_id,
        p.user_id as profile_user_id,
        p.bio,
        p.role
      FROM public.users u
      LEFT JOIN public.profiles p ON u.id = p.user_id
      ORDER BY u.created_at DESC
      LIMIT 10
    `)

    console.log('\n')
    sampleResult.rows.forEach((row, index) => {
      console.log(`${index + 1}. User: ${row.first_name} ${row.last_name} (${row.email})`)
      console.log(`   User ID: ${row.id}`)
      if (row.profile_id) {
        console.log(`   ✅ Profile exists: ${row.profile_id}`)
        console.log(`   Profile User ID: ${row.profile_user_id}`)
        if (row.bio) console.log(`   Bio: ${row.bio.substring(0, 50)}...`)
        if (row.role) console.log(`   Role: ${row.role}`)
      } else {
        console.log(`   ❌ No profile found`)
      }
      console.log('')
    })

    // Check RLS policies
    console.log('🔒 Checking RLS policies on profiles table:')
    const rlsResult = await client.query(`
      SELECT 
        schemaname,
        tablename,
        rowsecurity
      FROM pg_tables
      WHERE schemaname = 'public' AND tablename = 'profiles'
    `)
    
    if (rlsResult.rows.length > 0) {
      const rlsEnabled = rlsResult.rows[0].rowsecurity
      console.log(`   RLS enabled: ${rlsEnabled ? '✅ Yes' : '❌ No'}`)
    }

    // Check policies
    const policiesResult = await client.query(`
      SELECT 
        policyname,
        permissive,
        roles,
        cmd,
        qual,
        with_check
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = 'profiles'
    `)

    console.log(`\n   Policies (${policiesResult.rows.length}):`)
    policiesResult.rows.forEach((policy) => {
      console.log(`   - ${policy.policyname} (${policy.cmd})`)
    })

    // Check trigger
    console.log('\n🔧 Checking trigger:')
    const triggerResult = await client.query(`
      SELECT 
        tgname as trigger_name,
        tgrelid::regclass as table_name,
        tgenabled as enabled
      FROM pg_trigger
      WHERE tgname = 'on_user_created_create_profile'
    `)

    if (triggerResult.rows.length > 0) {
      console.log(`   ✅ Trigger exists: ${triggerResult.rows[0].trigger_name}`)
      console.log(`   Table: ${triggerResult.rows[0].table_name}`)
      console.log(`   Enabled: ${triggerResult.rows[0].enabled === 'O' ? 'Yes' : 'No'}`)
    } else {
      console.log(`   ❌ Trigger not found`)
    }

    // Test fetching a profile using the same query as the app
    console.log('\n🧪 Testing profile fetch (using app query):')
    if (sampleResult.rows.length > 0 && sampleResult.rows[0].id) {
      const testUserId = sampleResult.rows[0].id
      const testQuery = `
        SELECT 
          *,
          avatar_image:images!profiles_avatar_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
          cover_image:images!profiles_cover_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
        FROM profiles
        WHERE user_id = $1
      `
      
      try {
        const testResult = await client.query(testQuery, [testUserId])
        if (testResult.rows.length > 0) {
          console.log(`   ✅ Profile fetch successful for user ${testUserId}`)
          console.log(`   Profile ID: ${testResult.rows[0].id}`)
        } else {
          console.log(`   ❌ No profile found for user ${testUserId}`)
        }
      } catch (error: any) {
        console.log(`   ❌ Error fetching profile: ${error.message}`)
        console.log(`   This might be an RLS or foreign key issue`)
      }
    }

    await client.end()
    
    console.log('\n' + '='.repeat(70))
    if (missingCount === 0 && profileCount === userCount) {
      console.log('✅ All users have profiles!')
    } else {
      console.log('⚠️  Some users are missing profiles')
    }
    console.log('='.repeat(70))

  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

verifyProfiles().catch((error) => {
  console.error('❌ Fatal error:', error.message)
  process.exit(1)
})

