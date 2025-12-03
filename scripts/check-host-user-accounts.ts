/**
 * Check if service providers (hosts) have working user accounts
 * and can login to edit their listings
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkHostUserAccounts() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔍 Checking if service providers have working user accounts...\n')
    
    // Get all services with their host_id
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('id, title, host_id')
      .limit(100)
    
    if (servicesError) {
      console.error('❌ Error fetching services:', servicesError.message)
      process.exit(1)
    }
    
    if (!services || services.length === 0) {
      console.log('⚠️  No services found in database')
      process.exit(0)
    }
    
    console.log(`📊 Found ${services.length} services\n`)
    
    // Get unique host_ids
    const hostIds = [...new Set(services.map(s => s.host_id).filter(Boolean))]
    console.log(`📋 Found ${hostIds.length} unique hosts\n`)
    
    // Check if hosts exist in hosts table
    const { data: hosts, error: hostsError } = await supabase
      .from('hosts')
      .select('id, name')
      .in('id', hostIds)
    
    if (hostsError) {
      console.error('❌ Error fetching hosts:', hostsError.message)
      process.exit(1)
    }
    
    console.log(`✅ Found ${hosts?.length || 0} hosts in hosts table\n`)
    
    // Now check if these hosts have corresponding user accounts
    // We need to check if host.name matches user first_name + last_name
    // OR if there's a direct relationship
    
    // Get all users
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name')
      .limit(10000)
    
    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message)
      process.exit(1)
    }
    
    console.log(`👥 Found ${users?.length || 0} users in users table\n`)
    
    // Try to match hosts to users by name
    let matchedCount = 0
    let unmatchedHosts: any[] = []
    
    if (hosts && users) {
      for (const host of hosts) {
        // Try to find a user with matching name
        const matchedUser = users.find(u => {
          const fullName = `${u.first_name} ${u.last_name}`.trim()
          return fullName === host.name
        })
        
        if (matchedUser) {
          matchedCount++
        } else {
          unmatchedHosts.push(host)
        }
      }
    }
    
    console.log(`✅ Matched ${matchedCount} hosts to user accounts`)
    console.log(`⚠️  ${unmatchedHosts.length} hosts without matching user accounts\n`)
    
    if (unmatchedHosts.length > 0 && unmatchedHosts.length <= 10) {
      console.log('Hosts without matching user accounts:')
      unmatchedHosts.forEach(h => console.log(`  - ${h.name} (ID: ${h.id})`))
    } else if (unmatchedHosts.length > 10) {
      console.log(`  (Showing first 10 of ${unmatchedHosts.length} unmatched hosts)`)
      unmatchedHosts.slice(0, 10).forEach(h => console.log(`  - ${h.name} (ID: ${h.id})`))
    }
    
    // Check if services.host_id directly references users.id
    console.log('\n🔍 Checking if services.host_id references users.id...\n')
    
    let directMatchCount = 0
    let directUnmatched: any[] = []
    
    if (services && users) {
      for (const service of services) {
        if (service.host_id) {
          const matchedUser = users.find(u => u.id === service.host_id)
          if (matchedUser) {
            directMatchCount++
          } else {
            directUnmatched.push(service)
          }
        }
      }
    }
    
    console.log(`✅ ${directMatchCount} services have host_id that matches a user.id`)
    console.log(`⚠️  ${directUnmatched.length} services have host_id that doesn't match any user.id\n`)
    
    if (directUnmatched.length > 0 && directUnmatched.length <= 5) {
      console.log('Services with unmatched host_id:')
      directUnmatched.forEach(s => console.log(`  - ${s.title} (host_id: ${s.host_id})`))
    }
    
    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('SUMMARY')
    console.log('='.repeat(60))
    console.log(`Total services: ${services.length}`)
    console.log(`Unique hosts: ${hostIds.length}`)
    console.log(`Hosts in hosts table: ${hosts?.length || 0}`)
    console.log(`Hosts matched to users (by name): ${matchedCount}`)
    console.log(`Services with host_id matching user.id: ${directMatchCount}`)
    console.log(`\n⚠️  ${directUnmatched.length} services may not have working user accounts for login`)
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkHostUserAccounts()

