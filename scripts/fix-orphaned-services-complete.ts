/**
 * Complete fix for orphaned services
 * 
 * This script:
 * 1. Checks if user_id column exists
 * 2. Provides instructions if SQL migration is needed
 * 3. Runs data migration to link services to users
 * 
 * Usage: npx tsx scripts/fix-orphaned-services-complete.ts
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function fixOrphanedServices() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Fixing orphaned services...\n')
    
    // Step 1: Check if user_id column exists
    console.log('Step 1: Checking if user_id column exists...')
    
    // Try to fetch services with user_id to verify column exists
    const { data: testServices, error: servicesError } = await supabase
      .from('services')
      .select('id, title, host_id, user_id')
      .limit(1)
    
    if (servicesError) {
      if (servicesError.code === 'PGRST116' || servicesError.message.includes('user_id') || servicesError.message.includes('does not exist')) {
        console.log('❌ user_id column does not exist!\n')
        console.log('⚠️  You need to run the SQL migration first.\n')
        console.log('='.repeat(70))
        console.log('INSTRUCTIONS: Run SQL Migration in Supabase Dashboard')
        console.log('='.repeat(70))
        console.log('\n1. Go to: https://supabase.com/dashboard')
        console.log('2. Select your project')
        console.log('3. Navigate to SQL Editor')
        console.log('4. Copy and paste the SQL below:')
        console.log('\n' + '='.repeat(70))
        console.log(readFileSync(
          join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
          'utf-8'
        ))
        console.log('='.repeat(70))
        console.log('\n5. Click "Run" to execute the SQL')
        console.log('6. Wait for confirmation that the migration succeeded')
        console.log('7. Wait 10-30 seconds for PostgREST cache to refresh')
        console.log('8. Then run this script again: npx tsx scripts/fix-orphaned-services-complete.ts\n')
        process.exit(1)
      } else {
        console.error('❌ Error checking services:', servicesError.message)
        process.exit(1)
      }
    }
    
    console.log('✅ user_id column exists\n')
    
    // Step 2: Get all services with their hosts
    console.log('Step 2: Fetching services and hosts...')
    const { data: services, error: fetchError } = await supabase
      .from('services')
      .select('id, title, host_id, user_id')
    
    if (fetchError) {
      console.error('❌ Error fetching services:', fetchError.message)
      if (fetchError.message.includes('user_id') || fetchError.message.includes('does not exist')) {
        console.error('\n⚠️  It appears the user_id column was not found.')
        console.error('   This might be a PostgREST cache issue.')
        console.error('   Please run the SQL migration in Supabase Dashboard and wait 10-30 seconds before retrying.\n')
      }
      process.exit(1)
    }
    
    const totalServices = services?.length || 0
    const servicesWithUserId = services?.filter(s => s.user_id).length || 0
    const orphanedServices = services?.filter(s => !s.user_id && s.host_id) || []
    
    console.log(`📊 Found ${totalServices} total services`)
    console.log(`   ${servicesWithUserId} already have user_id`)
    console.log(`   ${orphanedServices.length} are orphaned (have host_id but no user_id)\n`)
    
    if (orphanedServices.length === 0) {
      console.log('✅ No orphaned services to fix!\n')
      process.exit(0)
    }
    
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
    
    // Step 4: Get all users (fetch in batches)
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
      
      if (!users || users.length === 0) {
        break
      }
      
      allUsers = allUsers.concat(users)
      page++
      
      if (users.length < pageSize) {
        break
      }
    }
    
    console.log(`👥 Found ${allUsers.length} users\n`)
    
    // Step 5: Create mapping from host to user
    console.log('Step 5: Creating host-to-user mapping...')
    const hostToUserMap = new Map<string, string>()
    const unmatchedHosts: any[] = []
    
    if (hosts && allUsers) {
      for (const host of hosts) {
        // Try to find a user with matching name (case-insensitive)
        const matchedUser = allUsers.find(u => {
          const fullName = `${u.first_name} ${u.last_name}`.trim()
          return fullName.toLowerCase() === host.name.toLowerCase()
        })
        
        if (matchedUser) {
          hostToUserMap.set(host.id, matchedUser.id)
        } else {
          unmatchedHosts.push(host)
        }
      }
    }
    
    console.log(`✅ Mapped ${hostToUserMap.size} hosts to users`)
    console.log(`⚠️  ${unmatchedHosts.length} hosts without matching user accounts\n`)
    
    if (unmatchedHosts.length > 0 && unmatchedHosts.length <= 10) {
      console.log('Hosts without matching user accounts:')
      unmatchedHosts.forEach(h => console.log(`  - ${h.name} (ID: ${h.id})`))
      console.log()
    } else if (unmatchedHosts.length > 10) {
      console.log(`  (Showing first 10 of ${unmatchedHosts.length} unmatched hosts)`)
      unmatchedHosts.slice(0, 10).forEach(h => console.log(`  - ${h.name} (ID: ${h.id})`))
      console.log()
    }
    
    // Step 6: Update orphaned services with user_id
    console.log('Step 6: Updating orphaned services with user_id...')
    let updatedCount = 0
    let skippedCount = 0
    const errors: Array<{ serviceId: string; error: string }> = []
    
    // Only process services that are orphaned (have host_id but no user_id)
    const servicesToUpdate = orphanedServices.filter(s => s.host_id)
    
    if (servicesToUpdate.length > 0) {
      // Update in batches for better performance
      const batchSize = 50
      
      for (let i = 0; i < servicesToUpdate.length; i += batchSize) {
        const batch = servicesToUpdate.slice(i, i + batchSize)
        
        for (const service of batch) {
          if (service.host_id) {
            const userId = hostToUserMap.get(service.host_id)
            
            if (userId) {
              // Only update if user_id is null to prevent overwriting
              const { error: updateError } = await supabase
                .from('services')
                .update({ user_id: userId })
                .eq('id', service.id)
                .is('user_id', null) // Only update if user_id is null
              
              if (updateError) {
                errors.push({ serviceId: service.id, error: updateError.message })
                console.error(`❌ Error updating service ${service.id}:`, updateError.message)
              } else {
                updatedCount++
                if (updatedCount % 100 === 0) {
                  process.stdout.write(`\r   Updated ${updatedCount}/${servicesToUpdate.length} services...`)
                }
              }
            } else {
              skippedCount++
            }
          }
        }
        
        // Small delay to avoid rate limiting
        if (i + batchSize < servicesToUpdate.length) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }
      
      if (updatedCount > 0) {
        console.log(`\r   Updated ${updatedCount}/${servicesToUpdate.length} services`)
      }
    }
    
    console.log(`\n✅ Updated ${updatedCount} services with user_id`)
    console.log(`⚠️  Skipped ${skippedCount} services (no matching user found)`)
    if (errors.length > 0) {
      console.log(`❌ ${errors.length} services had update errors`)
    }
    console.log()
    
    // Step 7: Verify results
    console.log('Step 7: Verifying results...')
    const { count, error: countError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    if (countError) {
      console.error('❌ Error verifying:', countError.message)
    } else {
      console.log(`✅ Total services with user_id: ${count || 0}\n`)
    }
    
    // Get a sample of updated services
    const { data: sampleServices, error: sampleError } = await supabase
      .from('services')
      .select('id, title, user_id, host_id')
      .not('user_id', 'is', null)
      .limit(5)
    
    if (!sampleError && sampleServices && sampleServices.length > 0) {
      console.log('Sample of services with user_id:')
      sampleServices.forEach(s => {
        console.log(`  - ${s.title} (user_id: ${s.user_id})`)
      })
      console.log()
    }
    
    // Summary
    console.log('='.repeat(70))
    console.log('MIGRATION SUMMARY')
    console.log('='.repeat(70))
    console.log(`Total services: ${totalServices}`)
    console.log(`Services with user_id (before): ${servicesWithUserId}`)
    console.log(`Orphaned services (before): ${orphanedServices.length}`)
    console.log(`Hosts mapped to users: ${hostToUserMap.size}`)
    console.log(`Services updated with user_id: ${updatedCount}`)
    console.log(`Services without matching user: ${skippedCount}`)
    if (errors.length > 0) {
      console.log(`Services with update errors: ${errors.length}`)
    }
    console.log(`Services with user_id (after): ${(count || 0)}`)
    console.log('\n✅ Migration complete!')
    console.log('\n💡 Next steps:')
    console.log('   1. Test login and editing functionality with a matched user account')
    console.log('   2. Update code to use service.user_id instead of service.host_id for ownership checks')
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

fixOrphanedServices()

