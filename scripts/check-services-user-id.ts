import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkServicesUserId() {
  const supabase = createAdminClient()
  
  console.log('🔍 Checking Services user_id Status\n')
  console.log('='.repeat(70))
  
  // Count total services
  const { count: totalCount } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
  
  // Count services with user_id
  const { count: withUserIdCount } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .not('user_id', 'is', null)
  
  // Count services without user_id
  const { count: withoutUserIdCount } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .is('user_id', null)
  
  console.log(`Total services: ${totalCount || 0}`)
  console.log(`Services with user_id: ${withUserIdCount || 0}`)
  console.log(`Services without user_id: ${withoutUserIdCount || 0}`)
  
  // Get a sample of services with user_id
  console.log('\n' + '='.repeat(70))
  console.log('\nSample services with user_id:\n')
  
  const { data: servicesWithUser, error } = await supabase
    .from('services')
    .select(`
      id,
      title,
      user_id,
      user:users(id, first_name, last_name, avatar_url)
    `)
    .not('user_id', 'is', null)
    .limit(5)
  
  if (error) {
    console.error('❌ Error:', error.message)
  } else if (servicesWithUser) {
    servicesWithUser.forEach((service, index) => {
      console.log(`${index + 1}. ${service.title}`)
      console.log(`   user_id: ${service.user_id}`)
      console.log(`   user: ${service.user ? `${service.user.first_name} ${service.user.last_name}`.trim() : 'NULL'}`)
      console.log(`   avatar_url: ${service.user?.avatar_url || 'NULL'}`)
      console.log()
    })
  }
}

checkServicesUserId().catch(console.error)

