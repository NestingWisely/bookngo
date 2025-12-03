/**
 * Migrate services to use user_id for ownership
 * This script will:
 * 1. Match hosts to users by name
 * 2. Update services with the matched user_id
 * 3. Report on the results
 * 
 * NOTE: Run the migration SQL file first: supabase/migrations/add-user-id-to-services.sql
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

export async function migrateServicesToUserOwnership() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Migrating services to use user_id for ownership...\n')
    console.log('⚠️  Make sure you have run the migration SQL file first:')
    console.log('   supabase/migrations/add-user-id-to-services.sql\n')
    
    // Step 1: Verify user_id column exists
    console.log('Step 1: Verifying user_id column exists...')
    const { data: testData, error: testError } = await supabase
      .from('services')
      .select('id, user_id')
      .limit(1)
    
    // Check if column exists by looking at the error code or data structure
    if (testError) {
      // PGRST116 = column not found in schema
      // 42703 = column does not exist (PostgreSQL error)
      if (testError.code === 'PGRST116' || testError.code === '42703' || testError.message.includes('user_id') || testError.message.includes('does not exist')) {
        console.error('❌ user_id column does NOT exist!')
        console.log('\n⚠️  Please run this SQL in Supabase SQL editor first:')
        console.log('   File: supabase/migrations/add-user-id-to-services.sql\n')
        process.exit(1)
      } else {
        console.error('❌ Unexpected error checking column:', testError.message)
        process.exit(1)
      }
    }
    
    // Also verify the column is actually in the returned data
    if (testData && testData.length > 0 && !('user_id' in testData[0])) {
      console.error('❌ user_id column does NOT exist in table structure!')
      console.log('\n⚠️  Please run this SQL in Supabase SQL editor first:')
      console.log('   File: supabase/migrations/add-user-id-to-services.sql\n')
      process.exit(1)
    }
    
    console.log('✅ user_id column exists\n')
    
    // Step 2: Get all services with their hosts
    console.log('Step 2: Fetching services and hosts...')
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('id, title, host_id')
      .not('host_id', 'is', null)
    
    if (servicesError) {
      console.error('❌ Error fetching services:', servicesError.message)
      process.exit(1)
    }
    
    console.log(`📊 Found ${services?.length || 0} services with host_id\n`)
    
    // Step 3: Get all hosts
    const { data: hosts, error: hostsError } = await supabase
      .from('hosts')
      .select('id, name')
    
    if (hostsError) {
      console.error('❌ Error fetching hosts:', hostsError.message)
      process.exit(1)
    }
    
    console.log(`📋 Found ${hosts?.length || 0} hosts\n`)
    
    // Step 4: Get all users (fetch in batches if needed)
    console.log('Step 3: Fetching users...')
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
    console.log('Step 4: Creating host-to-user mapping...')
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
    
    // Step 6: Update services with user_id
    console.log('Step 5: Updating services with user_id...')
    let updatedCount = 0
    let skippedCount = 0
    const errors: Array<{ serviceId: string; error: string }> = []
    
    if (services) {
      // Update in batches for better performance
      const batchSize = 50
      
      for (let i = 0; i < services.length; i += batchSize) {
        const batch = services.slice(i, i + batchSize)
        
        for (const service of batch) {
          if (service.host_id) {
            const userId = hostToUserMap.get(service.host_id)
            
            if (userId) {
              // Try update with retry logic for PostgREST cache issues
              let retries = 3
              let updateError: any = null
              
              while (retries > 0) {
                const { error } = await supabase
                  .from('services')
                  .update({ user_id: userId })
                  .eq('id', service.id)
                
                if (!error) {
                  updateError = null
                  break
                }
                
                // If it's a schema cache error, wait and retry
                if (error.message.includes('schema cache') || error.message.includes('user_id')) {
                  retries--
                  if (retries > 0) {
                    await new Promise(resolve => setTimeout(resolve, 2000))
                    continue
                  }
                }
                
                updateError = error
                break
              }
              
              if (updateError) {
                errors.push({ serviceId: service.id, error: updateError.message })
                if (errors.length <= 5) {
                  console.error(`❌ Error updating service ${service.id}:`, updateError.message)
                }
              } else {
                updatedCount++
                if (updatedCount % 50 === 0) {
                  process.stdout.write(`\r   Updated ${updatedCount} services...`)
                }
              }
            } else {
              skippedCount++
            }
          }
        }
        
        // Small delay to avoid rate limiting
        if (i + batchSize < services.length) {
          await new Promise(resolve => setTimeout(resolve, 100))
        }
      }
    }
    
    console.log(`✅ Updated ${updatedCount} services with user_id`)
    console.log(`⚠️  Skipped ${skippedCount} services (no matching user found)`)
    if (errors.length > 0) {
      console.log(`❌ ${errors.length} services had update errors`)
    }
    console.log()
    
    // Step 7: Verify results
    console.log('Step 6: Verifying results...')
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
      console.log('Sample of updated services:')
      sampleServices.forEach(s => {
        console.log(`  - ${s.title} (user_id: ${s.user_id})`)
      })
      console.log()
    }
    
    // Summary
    console.log('='.repeat(60))
    console.log('MIGRATION SUMMARY')
    console.log('='.repeat(60))
    console.log(`Total services: ${services?.length || 0}`)
    console.log(`Hosts mapped to users: ${hostToUserMap.size}`)
    console.log(`Services updated with user_id: ${updatedCount}`)
    console.log(`Services without matching user: ${skippedCount}`)
    if (errors.length > 0) {
      console.log(`Services with update errors: ${errors.length}`)
    }
    console.log('\n✅ Migration complete!')
    console.log('\n⚠️  Next steps:')
    console.log('   1. Update code to use service.user_id instead of service.host_id for ownership checks')
    console.log('   2. Test login and editing functionality with a matched user account')
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

migrateServicesToUserOwnership()
