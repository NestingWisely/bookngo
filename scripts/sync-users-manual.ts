/**
 * Manual script to sync auth.users to public.users
 * Uses admin client to directly insert missing users
 */

import dotenv from 'dotenv'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

import { createAdminClient } from '../lib/supabase/admin'

async function syncUsers() {
  try {
    console.log('🔄 Syncing auth.users to public.users...\n')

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

    // Get all public.users IDs
    const { data: publicUsers, error: publicError } = await supabase
      .from('users')
      .select('id')
    
    if (publicError) {
      console.error('❌ Error fetching public.users:', publicError)
      return
    }

    const publicUserIds = new Set((publicUsers || []).map(u => u.id))
    console.log(`📊 Existing public.users: ${publicUserIds.size}\n`)

    // Find missing users
    const missingUsers = authUsers.users.filter(
      authUser => !publicUserIds.has(authUser.id)
    )

    if (missingUsers.length === 0) {
      console.log('✅ All auth.users have corresponding public.users records!\n')
      return
    }

    console.log(`🔄 Syncing ${missingUsers.length} users...\n`)

    let synced = 0
    let failed = 0

    // Insert missing users
    for (const authUser of missingUsers) {
      try {
        const email = authUser.email || ''
        const emailParts = email.split('@')[0].split('.')
        const firstName = authUser.user_metadata?.first_name || emailParts[0] || 'User'
        const lastName = authUser.user_metadata?.last_name || 
          (emailParts.length > 1 ? emailParts[emailParts.length - 1] : 'User')

        const { data, error } = await supabase
          .from('users')
          .insert({
            id: authUser.id,
            first_name: firstName,
            last_name: lastName,
            email: email,
          })
          .select()
          .single()

        if (error) {
          // If error is due to conflict, user already exists (race condition)
          if (error.code === '23505' || error.message?.includes('duplicate')) {
            console.log(`   ✓ ${email} (already exists)`)
            synced++
          } else {
            console.error(`   ✗ ${email}: ${error.message}`)
            failed++
          }
        } else {
          console.log(`   ✓ ${email}`)
          synced++
        }
      } catch (error: any) {
        console.error(`   ✗ ${authUser.email}: ${error.message}`)
        failed++
      }
    }

    console.log(`\n✅ Sync complete!`)
    console.log(`   Synced: ${synced}`)
    console.log(`   Failed: ${failed}`)
    console.log(`   Total: ${missingUsers.length}\n`)

  } catch (error: any) {
    console.error('❌ Error syncing users:', error)
  }
}

// Run the sync
syncUsers()
  .then(() => {
    console.log('✅ Script complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

