/**
 * Script to check for auth.users that are not in public.users
 */

import dotenv from 'dotenv'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

import { createAdminClient } from '../lib/supabase/admin'

async function checkMissingUsers() {
  try {
    console.log('🔍 Checking for auth.users not in public.users...\n')

    const supabase = createAdminClient()

    // Get all auth.users
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()

    if (authError) {
      console.error('❌ Error fetching auth.users:', authError)
      return
    }

    if (!authUsers?.users || authUsers.users.length === 0) {
      console.log('⚠️  No users found in auth.users')
      return
    }

    console.log(`📊 Total auth.users: ${authUsers.users.length}\n`)

    // Get all public.users IDs using admin client (bypasses RLS)
    const { data: publicUsers, error: publicError } = await supabase
      .from('users')
      .select('id')
    
    if (publicError) {
      console.error('❌ Error fetching public.users:', publicError)
      return
    }

    const publicUserIds = new Set((publicUsers || []).map(u => u.id))
    console.log(`📊 Total public.users: ${publicUserIds.size}\n`)

    // Find missing users
    const missingUsers = authUsers.users.filter(
      authUser => !publicUserIds.has(authUser.id)
    )

    if (missingUsers.length === 0) {
      console.log('✅ All auth.users have corresponding public.users records!\n')
      return
    }

    console.log(`⚠️  Found ${missingUsers.length} auth.users without public.users records:\n`)

    missingUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email}`)
      console.log(`   ID: ${user.id}`)
      console.log(`   Created: ${user.created_at}`)
      console.log(`   Email confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`)
      console.log(`   Metadata:`, user.user_metadata || 'None')
      console.log('')
    })

    console.log(`\n💡 To sync these users, you can:`)
    console.log(`   1. Run the sync-existing-users.sql migration`)
    console.log(`   2. Or let users access their profile page (auto-sync will occur)`)
    console.log(`   3. Or use the POST /api/users/sync endpoint for each user\n`)

  } catch (error: any) {
    console.error('❌ Error checking missing users:', error)
  }
}

// Run the check
checkMissingUsers()
  .then(() => {
    console.log('✅ Check complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

