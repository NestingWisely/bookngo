/**
 * Quick script to check the total number of users in the database
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkUserCount() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔍 Checking user count in database...\n')
    
    // Get total count of users
    const { count, error } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    if (error) {
      console.error('❌ Error querying users:', error.message)
      process.exit(1)
    }
    
    console.log(`📊 Total users in database: ${count || 0}`)
    
    // Also get some basic stats
    const { data: recentUsers } = await supabase
      .from('users')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
    
    if (recentUsers && recentUsers.length > 0) {
      console.log(`📅 Most recent user created: ${new Date(recentUsers[0].created_at).toLocaleDateString()}`)
    }
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkUserCount()
