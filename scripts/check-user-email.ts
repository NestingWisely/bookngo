/**
 * Script to check if a user exists with a specific email
 */

import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

import { createAdminClient } from '@/lib/supabase/admin'

async function checkUserEmail(email: string) {
  try {
    const supabase = createAdminClient()
    
    console.log(`\n🔍 Checking for user with email: ${email}\n`)
    
    // Check in auth.users (Supabase Auth)
    console.log('1. Checking Supabase Auth (auth.users)...')
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()
    
    let authUser: any = null
    if (authError) {
      console.error('Error fetching auth users:', authError)
    } else {
      authUser = authUsers?.users?.find((u: any) => u.email?.toLowerCase() === email.toLowerCase())
      
      if (authUser) {
        console.log('✅ Found in auth.users:')
        console.log(`   ID: ${authUser.id}`)
        console.log(`   Email: ${authUser.email}`)
        console.log(`   Email Confirmed: ${authUser.email_confirmed_at ? 'Yes' : 'No'}`)
        console.log(`   Created: ${authUser.created_at}`)
        console.log(`   Last Sign In: ${authUser.last_sign_in_at || 'Never'}`)
      } else {
        console.log('❌ Not found in auth.users')
      }
    }
    
    // Check in public.users
    console.log('\n2. Checking public.users table...')
    const { data: publicUsers, error: publicError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name, role, created_at')
      .ilike('email', email)
      .limit(1)
    
    const publicUser = publicUsers && publicUsers.length > 0 ? publicUsers[0] : null
    if (publicError) {
      console.error('Error fetching public users:', publicError)
    } else if (publicUser) {
      console.log('✅ Found in public.users:')
      console.log(`   ID: ${publicUser.id}`)
      console.log(`   Email: ${publicUser.email}`)
      console.log(`   Name: ${publicUser.first_name} ${publicUser.last_name}`.trim() || 'N/A')
      console.log(`   Role: ${publicUser.role || 'user'}`)
      console.log(`   Created: ${publicUser.created_at}`)
    } else {
      console.log('❌ Not found in public.users')
    }
    
    // Check in profiles (if user exists in auth)
    if (authUser) {
      console.log('\n3. Checking profiles table...')
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, user_id, created_at')
        .eq('user_id', authUser.id)
        .single()
      
      if (profileError) {
        if (profileError.code === 'PGRST116') {
          console.log('❌ Not found in profiles (but user exists in auth)')
        } else {
          console.error('Error fetching profile:', profileError.message)
        }
      } else if (profile) {
        console.log('✅ Found in profiles:')
        console.log(`   Profile ID: ${profile.id}`)
        console.log(`   User ID: ${profile.user_id}`)
        console.log(`   Created: ${profile.created_at}`)
      }
    } else {
      console.log('\n3. Skipping profiles check (user not found in auth)')
    }
    
    console.log('\n' + '='.repeat(60))
    
    // Summary
    
    if (authUser || publicUser) {
      console.log('\n📋 SUMMARY:')
      console.log('   User EXISTS in the system')
      if (authUser) {
        console.log(`   ✅ Auth account: ${authUser.email}`)
        console.log(`   ✅ Can login: ${authUser.email_confirmed_at ? 'Yes' : 'No (email not confirmed)'}`)
      }
      if (publicUser) {
        console.log(`   ✅ Public user record: ${publicUser.email}`)
        console.log(`   ✅ Role: ${publicUser.role || 'user'}`)
      }
    } else {
      console.log('\n📋 SUMMARY:')
      console.log('   ❌ User DOES NOT EXIST in the system')
    }
    
  } catch (error: any) {
    console.error('Error:', error.message)
    process.exit(1)
  }
}

// Get email from command line argument
const email = process.argv[2]

if (!email) {
  console.error('Usage: npx tsx scripts/check-user-email.ts <email>')
  process.exit(1)
}

checkUserEmail(email)
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

