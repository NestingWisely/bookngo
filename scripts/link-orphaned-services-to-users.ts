import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function linkOrphanedServicesToUsers() {
  const supabase = createAdminClient()
  
  console.log('🔗 Linking Orphaned Services to Available Users\n')
  console.log('='.repeat(70))
  
  // Step 1: Find services without user_id
  console.log('\n1. Finding services without user_id...')
  const { data: orphanedServices, error: servicesError } = await supabase
    .from('services')
    .select('id, title, user_id')
    .is('user_id', null)
    .limit(100) // Process in batches
  
  if (servicesError) {
    console.error('❌ Error fetching orphaned services:', servicesError)
    return
  }
  
  console.log(`   Found ${orphanedServices?.length || 0} services without user_id`)
  
  if (!orphanedServices || orphanedServices.length === 0) {
    console.log('\n✅ No orphaned services found!')
    return
  }
  
  // Step 2: Find users from auth.users that don't have any services
  console.log('\n2. Finding users without services...')
  
  // Get all users from public.users (which are synced from auth.users)
  const { data: allUsers, error: usersError } = await supabase
    .from('users')
    .select('id, first_name, last_name, email')
    .order('created_at', { ascending: true })
  
  if (usersError) {
    console.error('❌ Error fetching users:', usersError)
    return
  }
  
  console.log(`   Found ${allUsers?.length || 0} total users`)
  
  // Get all services with user_id to find which users already have services
  const { data: servicesWithUsers, error: servicesWithUsersError } = await supabase
    .from('services')
    .select('user_id')
    .not('user_id', 'is', null)
  
  if (servicesWithUsersError) {
    console.error('❌ Error fetching services with users:', servicesWithUsersError)
    return
  }
  
  // Create a set of user IDs that already have services
  const usersWithServices = new Set(
    servicesWithUsers?.map(s => s.user_id).filter(Boolean) || []
  )
  
  // Filter to get users without services
  const availableUsers = allUsers?.filter(user => !usersWithServices.has(user.id)) || []
  
  console.log(`   Found ${availableUsers.length} users without services`)
  
  if (availableUsers.length === 0) {
    console.log('\n⚠️  No available users found! All users already have services.')
    return
  }
  
  // Step 3: Match services to users
  console.log('\n3. Matching services to users...')
  
  const assignments: Array<{ serviceId: string; serviceTitle: string; userId: string; userName: string }> = []
  const maxAssignments = Math.min(orphanedServices.length, availableUsers.length)
  
  for (let i = 0; i < maxAssignments; i++) {
    const service = orphanedServices[i]
    const user = availableUsers[i % availableUsers.length] // Cycle through available users
    
    assignments.push({
      serviceId: service.id,
      serviceTitle: service.title,
      userId: user.id,
      userName: `${user.first_name} ${user.last_name}`.trim()
    })
  }
  
  console.log(`   Prepared ${assignments.length} assignments`)
  
  // Step 4: Update services with user_id
  console.log('\n4. Updating services with user_id...')
  
  let successCount = 0
  let errorCount = 0
  
  for (const assignment of assignments) {
    const { error: updateError } = await supabase
      .from('services')
      .update({ user_id: assignment.userId })
      .eq('id', assignment.serviceId)
    
    if (updateError) {
      console.error(`   ❌ Failed to update service "${assignment.serviceTitle}":`, updateError.message)
      errorCount++
    } else {
      console.log(`   ✅ Linked "${assignment.serviceTitle}" to ${assignment.userName}`)
      successCount++
    }
  }
  
  console.log('\n' + '='.repeat(70))
  console.log('\n📊 Summary:')
  console.log(`   Total orphaned services: ${orphanedServices.length}`)
  console.log(`   Available users: ${availableUsers.length}`)
  console.log(`   Successfully linked: ${successCount}`)
  console.log(`   Failed: ${errorCount}`)
  
  if (successCount > 0) {
    console.log('\n✅ Successfully linked services to users!')
    console.log('\n💡 Note: You may need to refresh the page to see the changes.')
  }
}

linkOrphanedServicesToUsers().catch(console.error)

