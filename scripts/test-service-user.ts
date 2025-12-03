import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { getService } from '@/lib/supabase/queries'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function testServiceUser() {
  const serviceId = 'd3f12f70-e5b9-4360-a358-d59562da2f20'
  
  console.log('🔍 Testing Service User Data\n')
  console.log('='.repeat(70))
  console.log(`Service ID: ${serviceId}\n`)
  
  // Test 1: Check service directly
  const supabase = createAdminClient()
  const { data: serviceData, error: serviceError } = await supabase
    .from('services')
    .select(`
      id,
      title,
      user_id,
      user:users(id, first_name, last_name, email, avatar_url)
    `)
    .eq('id', serviceId)
    .single()
  
  if (serviceError) {
    console.error('❌ Error fetching service:', JSON.stringify(serviceError, null, 2))
    return
  }
  
  if (!serviceData) {
    console.error('❌ Service not found')
    return
  }
  
  console.log('Service Data:')
  console.log(`  Title: ${serviceData.title}`)
  console.log(`  user_id: ${serviceData.user_id || 'NULL'}`)
  console.log(`  user: ${serviceData.user ? JSON.stringify(serviceData.user, null, 2) : 'NULL'}`)
  
  // Test 2: Use getService function
  console.log('\n' + '='.repeat(70))
  console.log('\nUsing getService() function:\n')
  
  const service = await getService(serviceId)
  
  if (!service) {
    console.error('❌ Service not found via getService()')
    return
  }
  
  console.log('Service from getService():')
  console.log(`  Title: ${service.title}`)
  console.log(`  user_id: ${service.user_id || 'NULL'}`)
  console.log(`  user: ${service.user ? JSON.stringify({
    id: service.user.id,
    first_name: service.user.first_name,
    last_name: service.user.last_name,
    email: service.user.email,
    avatar_url: service.user.avatar_url
  }, null, 2) : 'NULL'}`)
  
  // Test 3: Check if user exists
  if (serviceData.user_id) {
    console.log('\n' + '='.repeat(70))
    console.log('\nChecking user in users table:\n')
    
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', serviceData.user_id)
      .single()
    
    if (userError) {
      console.error('❌ Error fetching user:', JSON.stringify(userError, null, 2))
    } else if (userData) {
      console.log('User Data:')
      console.log(JSON.stringify(userData, null, 2))
    } else {
      console.log('⚠️  User not found in users table')
    }
  } else {
    console.log('\n⚠️  Service has no user_id')
  }
}

testServiceUser().catch(console.error)

