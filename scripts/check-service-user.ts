import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkServiceUser() {
  const serviceId = 'ffd20505-27d8-47b8-a8da-ccffd325349c'
  const supabase = createAdminClient()
  
  console.log('🔍 Checking Service User Data\n')
  console.log('='.repeat(70))
  console.log(`Service ID: ${serviceId}\n`)
  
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

checkServiceUser().catch(console.error)

