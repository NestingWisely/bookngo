/**
 * Check counts for services, hosts, and service providers
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkEntityCounts() {
  try {
    const supabase = createAdminClient()
    
    console.log('📊 Checking entity counts...\n')
    
    // Count services
    const { count: servicesCount, error: servicesError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    if (servicesError) {
      console.error('❌ Error counting services:', servicesError.message)
    } else {
      console.log(`📦 Services: ${servicesCount || 0}`)
    }
    
    // Count hosts
    const { count: hostsCount, error: hostsError } = await supabase
      .from('hosts')
      .select('*', { count: 'exact', head: true })
    
    if (hostsError) {
      console.error('❌ Error counting hosts:', hostsError.message)
    } else {
      console.log(`👤 Hosts: ${hostsCount || 0}`)
    }
    
    // Count unique hosts that have services
    const { data: servicesWithHosts, error: servicesWithHostsError } = await supabase
      .from('services')
      .select('host_id')
      .not('host_id', 'is', null)
    
    if (!servicesWithHostsError && servicesWithHosts) {
      const uniqueHostIds = new Set(servicesWithHosts.map(s => s.host_id).filter(Boolean))
      console.log(`🔗 Unique hosts with services: ${uniqueHostIds.size}`)
    }
    
    // Count users
    const { count: usersCount, error: usersError } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    if (usersError) {
      console.error('❌ Error counting users:', usersError.message)
    } else {
      console.log(`👥 Users: ${usersCount || 0}`)
    }
    
    // Count services with user_id (service providers who can login)
    const { count: servicesWithUserId, error: servicesWithUserIdError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    if (!servicesWithUserIdError) {
      console.log(`✅ Services with user_id (service providers who can login): ${servicesWithUserId || 0}`)
    }
    
    // Count unique users who own services (service providers)
    const { data: servicesWithUsers, error: servicesWithUsersError } = await supabase
      .from('services')
      .select('user_id')
      .not('user_id', 'is', null)
    
    if (!servicesWithUsersError && servicesWithUsers) {
      const uniqueUserIds = new Set(servicesWithUsers.map(s => s.user_id).filter(Boolean))
      console.log(`🎯 Unique service providers (users with services): ${uniqueUserIds.size}`)
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('TERMINOLOGY EXPLANATION')
    console.log('='.repeat(60))
    console.log('📦 SERVICE: A listing/offering (e.g., "Photography Session", "Chef Service")')
    console.log('👤 HOST: The entity that provides the service (stored in hosts table)')
    console.log('🎯 SERVICE PROVIDER: A user account that owns/controls services (can login and edit)')
    console.log('👥 USER: Any registered user account in the system')
    console.log('\n💡 NOTE: A host becomes a "service provider" when they have a user account')
    console.log('   and their services are linked to that user account via user_id')
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkEntityCounts()

