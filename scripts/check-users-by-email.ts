/**
 * Check for users by email to see if there's an ID mismatch
 */

import dotenv from 'dotenv'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

import { createAdminClient } from '../lib/supabase/admin'

async function checkUsersByEmail() {
  try {
    console.log('🔍 Checking for ID mismatches between auth.users and public.users...\n')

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

    // Get all public.users with email and id
    const { data: publicUsers, error: publicError } = await supabase
      .from('users')
      .select('id, email')
    
    if (publicError) {
      console.error('❌ Error fetching public.users:', publicError)
      return
    }

    // Create maps for easy lookup
    const publicUsersById = new Map((publicUsers || []).map(u => [u.id, u]))
    const publicUsersByEmail = new Map((publicUsers || []).map(u => [u.email?.toLowerCase(), u]))

    console.log(`📊 Total auth.users: ${authUsers.users.length}`)
    console.log(`📊 Total public.users: ${publicUsers?.length || 0}\n`)

    let missingById = 0
    let foundByEmail = 0
    let idMismatches: Array<{ email: string; authId: string; publicId: string }> = []

    // Check each auth user
    for (const authUser of authUsers.users) {
      const existsById = publicUsersById.has(authUser.id)
      const existsByEmail = publicUsersByEmail.has(authUser.email?.toLowerCase())
      const publicUser = existsByEmail ? publicUsersByEmail.get(authUser.email?.toLowerCase()) : null

      if (!existsById) {
        missingById++
        if (existsByEmail && publicUser && publicUser.id !== authUser.id) {
          idMismatches.push({
            email: authUser.email || 'unknown',
            authId: authUser.id,
            publicId: publicUser.id,
          })
          foundByEmail++
        }
      }
    }

    console.log(`⚠️  Users missing by ID: ${missingById}`)
    console.log(`   Found by email: ${foundByEmail}`)
    console.log(`   ID mismatches: ${idMismatches.length}\n`)

    if (idMismatches.length > 0) {
      console.log('🔍 Users with ID mismatches (exist in public.users with different ID):\n')
      idMismatches.slice(0, 10).forEach((mismatch, index) => {
        console.log(`${index + 1}. ${mismatch.email}`)
        console.log(`   Auth ID: ${mismatch.authId}`)
        console.log(`   Public ID: ${mismatch.publicId}`)
        console.log('')
      })
      if (idMismatches.length > 10) {
        console.log(`   ... and ${idMismatches.length - 10} more\n`)
      }
    }

    if (missingById > 0 && idMismatches.length === 0) {
      console.log('✅ All missing users are truly missing (no email match either)\n')
    }

  } catch (error: any) {
    console.error('❌ Error checking users:', error)
  }
}

// Run the check
checkUsersByEmail()
  .then(() => {
    console.log('✅ Check complete')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

