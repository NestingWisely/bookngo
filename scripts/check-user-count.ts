/**
 * Quick script to check user counts in Supabase
 * 
 * Usage: npx tsx scripts/check-user-count.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { Client } from 'pg'
import { createAdminClient } from '../lib/supabase/admin'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkUserCounts() {
  try {
    // Method 1: Try using Supabase admin client for public.users
    const supabase = createAdminClient()
    
    console.log('🔍 Checking user counts...\n')
    
    // Check public.users count
    const { count: publicUsersCount, error: publicUsersError } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    if (publicUsersError) {
      console.error('Error querying public.users:', publicUsersError.message)
    } else {
      console.log(`📊 public.users count: ${publicUsersCount || 0}`)
    }
    
    // Method 2: Use direct PostgreSQL connection for auth.users
    if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
      console.warn('\n⚠️  Missing SUPABASE_PASSWORD, cannot check auth.users directly')
      console.log('   Expected count: 5000 (based on trim-users-to-5000 migration)')
      return
    }
    
    // Extract database connection details from Supabase URL
    const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
    const dbHost = `db.${projectRef}.supabase.co`
    const dbPort = 5432
    const dbUser = 'postgres'
    const dbName = 'postgres'
    
    const client = new Client({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: SUPABASE_PASSWORD,
      database: dbName,
      ssl: {
        rejectUnauthorized: false,
        require: true,
      },
    })
    
    await client.connect()
    console.log('✅ Connected to database\n')
    
    // Query auth.users count
    const authUsersResult = await client.query('SELECT COUNT(*) FROM auth.users')
    const authUsersCount = parseInt(authUsersResult.rows[0].count)
    
    console.log(`📊 auth.users count: ${authUsersCount}`)
    console.log(`📊 public.users count: ${publicUsersCount || 0}`)
    
    // Expected count based on migrations
    const expectedCount = 5000
    console.log(`\n📋 Expected count: ${expectedCount} (from trim-users-to-5000 migration)`)
    
    if (authUsersCount === expectedCount) {
      console.log(`\n✅ User count matches expected value!`)
    } else if (authUsersCount > expectedCount) {
      console.log(`\n⚠️  User count is ${authUsersCount - expectedCount} more than expected`)
      console.log(`   Consider running: npm run cleanup-database`)
    } else {
      console.log(`\n⚠️  User count is ${expectedCount - authUsersCount} less than expected`)
      console.log(`   This might be normal if cleanup was already run`)
    }
    
    // Check if public.users matches auth.users
    if (publicUsersCount === authUsersCount) {
      console.log(`\n✅ public.users count matches auth.users count`)
    } else {
      console.log(`\n⚠️  public.users count (${publicUsersCount}) does not match auth.users count (${authUsersCount})`)
      console.log(`   This might indicate a sync issue`)
    }
    
    await client.end()
  } catch (error: any) {
    console.error('\n❌ Error checking user counts:')
    console.error(error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    process.exit(1)
  }
}

// Run the check
checkUserCounts()

