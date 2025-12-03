/**
 * Wait for user_id column to exist, then run data migration
 * Polls Supabase every 5 seconds until column exists
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function waitForColumnAndMigrate() {
  const supabase = createAdminClient()
  const maxAttempts = 60 // 5 minutes max
  let attempts = 0
  
  console.log('⏳ Waiting for user_id column to be added...\n')
  console.log('(Make sure you\'ve run the SQL migration in Supabase Dashboard)\n')
  
  while (attempts < maxAttempts) {
    attempts++
    
    // Check if column exists
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .limit(1)
    
    if (error) {
      console.error('❌ Error:', error.message)
      await new Promise(resolve => setTimeout(resolve, 5000))
      continue
    }
    
    if (data && data.length > 0 && 'user_id' in data[0]) {
      console.log(`✅ user_id column found after ${attempts} attempt(s)!\n`)
      console.log('Running data migration...\n')
      
      // Import and run data migration
      const { migrateServicesToUserOwnership } = await import('./migrate-services-to-user-ownership')
      await migrateServicesToUserOwnership()
      return
    }
    
    if (attempts % 6 === 0) {
      console.log(`⏳ Still waiting... (${attempts * 5} seconds elapsed)`)
      console.log('   Make sure you\'ve run the SQL migration in Supabase Dashboard\n')
    }
    
    await new Promise(resolve => setTimeout(resolve, 5000))
  }
  
  console.error('❌ Timeout: user_id column not found after 5 minutes')
  console.log('Please verify the SQL migration was run successfully in Supabase Dashboard')
  process.exit(1)
}

waitForColumnAndMigrate().catch(console.error)

