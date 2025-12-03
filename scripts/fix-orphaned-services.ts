/**
 * Fix orphaned services by linking them to user accounts
 * This script will:
 * 1. Verify user_id column exists
 * 2. Match hosts to users by name (with better matching logic)
 * 3. Update services in batches with proper error handling
 * 4. Report detailed results
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function fixOrphanedServices() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Fixing orphaned services...\n')
    
    // Step 1: Verify user_id column exists
    console.log('Step 1: Verifying user_id column exists...')
    const { error: testError } = await supabase
      .from('services')
      .select('user_id')
      .limit(1)
    
    if (testError && testError.code === 'PGRST116') {
      console.error('❌ user_id column does not exist!')
      console.log('\n⚠️  Please run the SQL migration first in Supabase SQL editor')
      console.log('   File: supabase/migrations/add-user-id-to-services.sql\n')
      process.exit(1)
    }
    
    console.log('✅ user_id column exists\n')
    
    // Step 2: Get all services (including those without host_id)
    console.log('Step 2: Fetching all services...')
    // First try without user_id to avoid schema cache issues
    const { data: allServices, error: servicesError } = await supabase
      .from('services')
      .select('id, title, host_id')
    
    if (servicesError) {
      console.error('❌ Error fetching services:', servicesError.message)
      process.exit(1)
    }
    
    const servicesWithHost = allServices?.filter(s => s.host_id) || []
    
    // Check how many already have user_id by trying to query it
    let servicesWithUserId = 0
    try {
      const { count } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .not('user_id', 'is', null)
      servicesWithUserId = count || 0
    } catch (error: any) {
      // If column doesn't exist or query fails, assume 0
      console.log('⚠️  Could not check existing user_id count (column may not exist yet)')
      servicesWithUserId = 0
    }
    
    const orphanedCount = (allServices?.length || 0) - servicesWithUserId
    
    console.log(`📊 Total services: ${allServices?.length || 0}`)
    console.log(`   - Services with host_id: ${servicesWithHost.length}`)
    console.log(`   - Services with user_id: ${servicesWithUserId}`)
    console.log(`   - Orphaned services (estimated): ${orphanedCount}\n`)
    
    // Step 3: Get all hosts
    console.log('Step 3: Fetching hosts...')
    const { data: hosts, error: hostsError } = await supabase
      .from('hosts')
      .select('id, name')
    
    if (hostsError) {
      console.error('❌ Error fetching hosts:', hostsError.message)
      process.exit(1)
    }
    
    console.log(`📋 Found ${hosts?.length || 0} hosts\n`)
    
    // Step 4: Get all users (in batches)
    console.log('Step 4: Fetching users...')
    let allUsers: any[] = []
    let page = 0
    const pageSize = 1000
    
    while (true) {
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, email, first_name, last_name')
        .range(page * pageSize, (page + 1) * pageSize - 1)
        .order('created_at', { ascending: true })
      
      if (usersError) {
        console.error('❌ Error fetching users:', usersError.message)
        process.exit(1)
      }
      
      if (!users || users.length === 0) break
      
      allUsers = allUsers.concat(users)
      page++
      
      if (users.length < pageSize) break
    }
    
    console.log(`👥 Found ${allUsers.length} users\n`)
    
    // Step 5: Create host-to-user mapping (improved matching)
    console.log('Step 5: Creating host-to-user mapping...')
    const hostToUserMap = new Map<string, string>()
    const unmatchedHosts: any[] = []
    
    // Create user name map for faster lookup
    const userNameMap = new Map<string, string>()
    allUsers.forEach(user => {
      const fullName = `${user.first_name} ${user.last_name}`.trim().toLowerCase()
      if (fullName) {
        userNameMap.set(fullName, user.id)
      }
    })
    
    if (hosts) {
      for (const host of hosts) {
        const hostNameLower = host.name.trim().toLowerCase()
        const userId = userNameMap.get(hostNameLower)
        
        if (userId) {
          hostToUserMap.set(host.id, userId)
        } else {
          unmatchedHosts.push(host)
        }
      }
    }
    
    console.log(`✅ Mapped ${hostToUserMap.size} hosts to users`)
    console.log(`⚠️  ${unmatchedHosts.length} hosts without matching user accounts\n`)
    
    // Step 6: Update services in batches
    console.log('Step 6: Updating services with user_id...')
    let updatedCount = 0
    let skippedCount = 0
    const errors: Array<{ serviceId: string; error: string }> = []
    
    const batchSize = 100
    // Update all services with host_id that have a matching user
    // We'll use WHERE user_id IS NULL to avoid overwriting existing values
    const servicesToUpdate = servicesWithHost
    
    console.log(`   Processing ${servicesToUpdate.length} services with host_id...\n`)
    
    for (let i = 0; i < servicesToUpdate.length; i += batchSize) {
      const batch = servicesToUpdate.slice(i, i + batchSize)
      
      // Process batch
      for (const service of batch) {
        if (service.host_id) {
          const userId = hostToUserMap.get(service.host_id)
          
          if (userId) {
            // Use upsert with conflict handling - only update if user_id is null
            const { error: updateError } = await supabase
              .from('services')
              .update({ user_id: userId })
              .eq('id', service.id)
              .is('user_id', null) // Only update if user_id is currently null
            
            if (updateError) {
              // If error is about column not existing, that's expected
              if (updateError.message.includes('does not exist') || updateError.code === 'PGRST116') {
                console.error('\n❌ user_id column does not exist in database!')
                console.error('   Please run the SQL migration first in Supabase SQL Editor')
                console.error('   File: supabase/migrations/add-user-id-to-services.sql\n')
                process.exit(1)
              }
              
              errors.push({ serviceId: service.id, error: updateError.message })
              if (errors.length <= 10) {
                console.error(`❌ Error updating service ${service.id}:`, updateError.message)
              }
            } else {
              updatedCount++
              if (updatedCount % 100 === 0) {
                console.log(`   Progress: ${updatedCount}/${servicesToUpdate.length} updated...`)
              }
            }
          } else {
            skippedCount++
          }
        }
      }
      
      // Small delay to avoid rate limiting
      if (i + batchSize < servicesToUpdate.length) {
        await new Promise(resolve => setTimeout(resolve, 200))
      }
    }
    
    console.log(`\n✅ Updated ${updatedCount} services with user_id`)
    console.log(`⚠️  Skipped ${skippedCount} services (no matching user found)`)
    if (errors.length > 0) {
      console.log(`❌ ${errors.length} services had update errors`)
      if (errors.length <= 10) {
        errors.forEach(e => console.log(`   - Service ${e.serviceId}: ${e.error}`))
      }
    }
    console.log()
    
    // Step 7: Final verification
    console.log('Step 7: Final verification...')
    const { count: totalWithUserId, error: countError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const { count: totalOrphaned, error: orphanedError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .is('user_id', null)
    
    console.log(`✅ Services with user_id: ${totalWithUserId || 0}`)
    console.log(`⚠️  Orphaned services (no user_id): ${totalOrphaned || 0}\n`)
    
    // Summary
    console.log('='.repeat(60))
    console.log('FIX SUMMARY')
    console.log('='.repeat(60))
    console.log(`Total services: ${allServices?.length || 0}`)
    console.log(`Services updated: ${updatedCount}`)
    console.log(`Services now linked to users: ${totalWithUserId || 0}`)
    console.log(`Still orphaned: ${totalOrphaned || 0}`)
    if (servicesToUpdate.length > 0) {
      console.log(`Success rate: ${((updatedCount / servicesToUpdate.length) * 100).toFixed(1)}%`)
    }
    console.log('\n✅ Fix complete!')
    
    if (totalOrphaned && totalOrphaned > 0) {
      console.log('\n⚠️  Remaining orphaned services need manual linking or user account creation')
    }
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

fixOrphanedServices()

