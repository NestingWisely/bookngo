/**
 * Test inserting a single user to see what error occurs
 */

import dotenv from 'dotenv'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

import { createAdminClient } from '../lib/supabase/admin'

async function testInsert() {
  try {
    console.log('🧪 Testing single user insert...\n')

    const supabase = createAdminClient()

    // Get first missing user
    const { data: authUsers } = await supabase.auth.admin.listUsers()
    if (!authUsers?.users || authUsers.users.length === 0) {
      console.log('⚠️  No auth users found')
      return
    }

    const { data: publicUsers } = await supabase.from('users').select('id')
    const publicUserIds = new Set((publicUsers || []).map(u => u.id))
    
    const missingUser = authUsers.users.find(u => !publicUserIds.has(u.id))
    
    if (!missingUser) {
      console.log('✅ No missing users found')
      return
    }

    console.log(`Testing insert for: ${missingUser.email}`)
    console.log(`Auth ID: ${missingUser.id}\n`)

    const email = missingUser.email || ''
    const emailParts = email.split('@')[0].split('.')
    const firstName = missingUser.user_metadata?.first_name || emailParts[0] || 'User'
    const lastName = missingUser.user_metadata?.last_name || 
      (emailParts.length > 1 ? emailParts[emailParts.length - 1] : 'User')

    const { data, error } = await supabase
      .from('users')
      .insert({
        id: missingUser.id,
        first_name: firstName,
        last_name: lastName,
        email: email,
      })
      .select()
      .single()

    if (error) {
      console.error('❌ Insert failed:')
      console.error(`   Code: ${error.code}`)
      console.error(`   Message: ${error.message}`)
      console.error(`   Details: ${error.details}`)
      console.error(`   Hint: ${error.hint}`)
    } else {
      console.log('✅ Insert successful!')
      console.log(`   User ID: ${data.id}`)
      console.log(`   Email: ${data.email}`)
    }

  } catch (error: any) {
    console.error('❌ Error:', error.message)
  }
}

testInsert()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

