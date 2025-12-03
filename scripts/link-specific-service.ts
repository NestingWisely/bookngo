import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function linkSpecificService() {
  const serviceId = 'ffd20505-27d8-47b8-a8da-ccffd325349c'
  const userId = '382dae5a-da6b-4c6d-be1d-abfd859c028a' // Adeline Thomas
  
  const supabase = createAdminClient()
  
  console.log('🔗 Linking Specific Service to User\n')
  console.log('='.repeat(70))
  console.log(`Service ID: ${serviceId}`)
  console.log(`User ID: ${userId}\n`)
  
  // Check if user already has services
  const { data: userServices, error: checkError } = await supabase
    .from('services')
    .select('id, title')
    .eq('user_id', userId)
  
  if (checkError) {
    console.error('❌ Error checking user services:', checkError)
    return
  }
  
  if (userServices && userServices.length > 0) {
    console.log(`⚠️  User already has ${userServices.length} service(s):`)
    userServices.forEach(s => console.log(`   - ${s.title}`))
    console.log('\n⚠️  Proceeding anyway...\n')
  } else {
    console.log('✅ User has no existing services\n')
  }
  
  // Update the service
  const { error: updateError } = await supabase
    .from('services')
    .update({ user_id: userId })
    .eq('id', serviceId)
  
  if (updateError) {
    console.error('❌ Error updating service:', updateError)
    return
  }
  
  // Verify the update
  const { data: service, error: verifyError } = await supabase
    .from('services')
    .select('id, title, user_id, user:users(id, first_name, last_name)')
    .eq('id', serviceId)
    .single()
  
  if (verifyError) {
    console.error('❌ Error verifying update:', verifyError)
    return
  }
  
  console.log('✅ Successfully linked service!')
  console.log(`   Service: ${service?.title}`)
  console.log(`   User: ${service?.user ? `${service.user.first_name} ${service.user.last_name}`.trim() : 'N/A'}`)
  console.log(`   user_id: ${service?.user_id}`)
}

linkSpecificService().catch(console.error)

