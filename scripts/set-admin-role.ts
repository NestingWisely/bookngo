/**
 * Script to set a user as admin by updating their role in the users table
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { Client } from 'pg'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

import { createAdminClient } from '@/lib/supabase/admin'

async function setAdminRole(email: string) {
  try {
    const supabase = createAdminClient()
    
    console.log(`\n🔐 Setting admin role for: ${email}\n`)
    
    // First, find the user in auth.users to get their ID
    console.log('1. Finding user in auth.users...')
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Error fetching auth users:', authError)
      process.exit(1)
    }
    
    const authUser = authUsers?.users?.find((u: any) => u.email?.toLowerCase() === email.toLowerCase())
    
    if (!authUser) {
      console.error(`❌ User with email ${email} not found in auth.users`)
      console.log('\n💡 Make sure the user has signed up and their account exists.')
      process.exit(1)
    }
    
    console.log('✅ Found user in auth.users:')
    console.log(`   ID: ${authUser.id}`)
    console.log(`   Email: ${authUser.email}`)
    console.log(`   Email Confirmed: ${authUser.email_confirmed_at ? 'Yes' : 'No'}`)
    
    // Check if user exists in public.users
    console.log('\n2. Checking public.users table...')
    const { data: publicUser, error: publicError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name, role')
      .eq('id', authUser.id)
      .single()
    
    if (publicError) {
      if (publicError.code === 'PGRST116') {
        console.error('❌ User not found in public.users table')
        console.log('\n💡 The user record may not have been created yet. Please ensure the user has completed signup.')
        process.exit(1)
      } else {
        console.error('❌ Error fetching user:', publicError)
        process.exit(1)
      }
    }
    
    if (publicUser) {
      console.log('✅ Found user in public.users:')
      console.log(`   ID: ${publicUser.id}`)
      console.log(`   Email: ${publicUser.email}`)
      console.log(`   Name: ${publicUser.first_name} ${publicUser.last_name}`.trim() || 'N/A')
      console.log(`   Current Role: ${publicUser.role || 'user'}`)
    }
    
    // Check current app_metadata
    console.log(`\n   Current App Metadata:`, JSON.stringify(authUser.app_metadata || {}, null, 2))
    
    // Update is_super_admin column in auth.users table directly via SQL
    console.log('\n3. Setting is_super_admin in auth.users table...')
    
    const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
    const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD
    
    if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
      console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD in environment variables')
      process.exit(1)
    }
    
    // Connect directly to PostgreSQL to update auth.users table
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
    const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
    const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`
    
    const pgClient = new Client({
      connectionString,
      ssl: { rejectUnauthorized: false }
    })
    
    try {
      await pgClient.connect()
      console.log('✅ Connected to PostgreSQL')
      
      // Update is_super_admin column
      const updateQuery = `
        UPDATE auth.users
        SET is_super_admin = true
        WHERE id = $1
        RETURNING id, email, is_super_admin
      `
      
      const result = await pgClient.query(updateQuery, [authUser.id])
      
      if (result.rows.length > 0) {
        const updatedUser = result.rows[0]
        console.log('✅ Successfully set is_super_admin in auth.users!')
        console.log(`   User ID: ${updatedUser.id}`)
        console.log(`   Email: ${updatedUser.email}`)
        console.log(`   is_super_admin: ${updatedUser.is_super_admin}`)
      } else {
        console.error('❌ No rows updated')
        await pgClient.end()
        process.exit(1)
      }
      
      await pgClient.end()
    } catch (pgError: any) {
      console.error('❌ Error updating is_super_admin:', pgError.message)
      await pgClient.end()
      process.exit(1)
    }
    
    // Also update app_metadata for JWT token inclusion
    console.log('\n4. Setting super admin in app_metadata (for JWT)...')
    const { data: updatedAuthUser, error: authUpdateError } = await supabase.auth.admin.updateUserById(
      authUser.id,
      {
        app_metadata: {
          ...authUser.app_metadata,
          role: 'super-admin',
          super_admin: true
        }
      }
    )
    
    if (authUpdateError) {
      console.warn('⚠️  Warning: Could not update app_metadata:', authUpdateError.message)
      console.log('   (is_super_admin column was still updated successfully)')
    } else if (updatedAuthUser) {
      console.log('✅ Successfully updated app_metadata!')
      console.log(`   App Metadata:`, JSON.stringify(updatedAuthUser.user.app_metadata || {}, null, 2))
    }
    
    // Also update the role in public.users table for consistency
    console.log('\n5. Updating role in public.users table...')
    const { data: updatedUser, error: updateError } = await supabase
      .from('users')
      .update({ role: 'super-admin' })
      .eq('id', authUser.id)
      .select('id, email, first_name, last_name, role')
      .single()
    
    if (updateError) {
      console.warn('⚠️  Warning: Could not update public.users role:', updateError.message)
      console.log('   (This is okay if the user record doesn\'t exist yet)')
    } else if (updatedUser) {
      console.log('✅ Successfully updated role in public.users!')
      console.log(`   Public Role: ${updatedUser.role}`)
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('✅ SUPER ADMIN ROLE SET SUCCESSFULLY!')
    console.log('='.repeat(60))
    console.log('\n📋 Updated Details:')
    console.log(`   User ID: ${authUser.id}`)
    console.log(`   Email: ${authUser.email}`)
    console.log(`   is_super_admin (auth.users): true`)
    console.log(`   App Metadata Role: super-admin`)
    if (updatedUser) {
      console.log(`   Public Role: ${updatedUser.role}`)
    }
    console.log('\n💡 The user can now:')
    console.log('   - Access admin dashboard at /admin')
    console.log('   - Manage users, services, and categories')
    console.log('   - Access admin-only API endpoints')
    console.log('   - The role is included in their JWT token')
    console.log('\n⚠️  Note: The user MUST log out and log back in for the role change to take effect.')
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

// Get email from command line argument
const email = process.argv[2]

if (!email) {
  console.error('Usage: npx tsx scripts/set-admin-role.ts <email>')
  console.error('Example: npx tsx scripts/set-admin-role.ts ripgraphics2@gmail.com')
  process.exit(1)
}

setAdminRole(email)
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

