/**
 * Complete orphan fix process
 * This script guides you through fixing orphaned services
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function completeOrphanFix() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Complete Orphan Fix Process\n')
    console.log('='.repeat(60))
    
    // Step 1: Check if column exists
    console.log('\nStep 1: Checking if user_id column exists...')
    let columnExists = false
    
    try {
      const { error } = await supabase
        .from('services')
        .select('user_id')
        .limit(1)
      
      if (!error || error.code !== 'PGRST116') {
        columnExists = true
        console.log('✅ user_id column exists\n')
      } else {
        console.log('❌ user_id column does NOT exist\n')
      }
    } catch (error: any) {
      if (error.message?.includes('does not exist')) {
        console.log('❌ user_id column does NOT exist\n')
      } else {
        throw error
      }
    }
    
    // If column doesn't exist, show SQL to run
    if (!columnExists) {
      console.log('⚠️  ACTION REQUIRED: Run SQL Migration First\n')
      console.log('📋 Copy and paste this SQL into Supabase SQL Editor:')
      console.log('   https://supabase.com/dashboard > Your Project > SQL Editor\n')
      console.log('='.repeat(60))
      
      const migrationPath = join(process.cwd(), 'supabase', 'migrations', 'add-user-id-to-services.sql')
      const migrationSQL = readFileSync(migrationPath, 'utf-8')
      console.log(migrationSQL)
      console.log('='.repeat(60))
      console.log('\n📝 Steps:')
      console.log('   1. Go to Supabase Dashboard > SQL Editor')
      console.log('   2. Copy the SQL above')
      console.log('   3. Paste and click "Run"')
      console.log('   4. Wait for success message')
      console.log('   5. Run this script again: npx tsx scripts/complete-orphan-fix.ts\n')
      process.exit(1)
    }
    
    // Step 2: Get current status
    console.log('Step 2: Getting current status...')
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    let servicesWithUserId = 0
    try {
      const { count } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .not('user_id', 'is', null)
      servicesWithUserId = count || 0
    } catch (error) {
      servicesWithUserId = 0
    }
    
    const orphanedCount = (totalServices || 0) - servicesWithUserId
    
    console.log(`   Total services: ${totalServices || 0}`)
    console.log(`   Services with user_id: ${servicesWithUserId}`)
    console.log(`   Orphaned services: ${orphanedCount}\n`)
    
    if (orphanedCount === 0) {
      console.log('✅ No orphaned services! All services are linked to users.\n')
      process.exit(0)
    }
    
    // Step 3: Run the fix
    console.log('Step 3: Running fix script...\n')
    console.log('='.repeat(60))
    
    // Import and run the fix logic
    const { execSync } = require('child_process')
    try {
      execSync('npx tsx scripts/fix-orphaned-services.ts', { 
        stdio: 'inherit',
        cwd: process.cwd()
      })
    } catch (error: any) {
      console.error('\n❌ Fix script failed')
      process.exit(1)
    }
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

completeOrphanFix()

