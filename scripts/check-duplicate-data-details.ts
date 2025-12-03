import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkDetails() {
  const supabase = createAdminClient()

  console.log('🔍 Checking duplicate data details...\n')
  console.log('='.repeat(70))

  // Check reviews.author vs users data
  console.log('\n📊 Reviews Table - Checking author duplication:\n')
  const { data: reviewsSample } = await supabase
    .from('reviews')
    .select('id, author, author_location, user_id')
    .not('user_id', 'is', null)
    .limit(5)

  if (reviewsSample && reviewsSample.length > 0) {
    console.log('   Sample reviews with user_id:')
    reviewsSample.forEach((r: any) => {
      console.log(`      Review ${r.id}:`)
      console.log(`         author: ${r.author || 'NULL'}`)
      console.log(`         author_location: ${r.author_location || 'NULL'}`)
      console.log(`         user_id: ${r.user_id}`)
    })

    // Check if author matches user data
    const userId = reviewsSample[0]?.user_id
    if (userId) {
      const { data: user } = await supabase
        .from('users')
        .select('first_name, last_name, location')
        .eq('id', userId)
        .single()

      if (user) {
        const fullName = `${user.first_name} ${user.last_name}`
        console.log(`\n   User data for ${userId}:`)
        console.log(`      Name: ${fullName}`)
        console.log(`      Location: ${user.location || 'NULL'}`)
        console.log(`   ⚠️  Review author "${reviewsSample[0]?.author}" may duplicate user name`)
      }
    }
  }

  // Check users.email vs auth.users
  console.log('\n📊 Users Table - Checking email duplication:\n')
  const { count: usersWithEmail } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true })
    .not('email', 'is', null)

  console.log(`   Users with email: ${usersWithEmail || 0}`)
  console.log('   Note: email in public.users may be needed for public queries')

  // Check JSONB columns
  console.log('\n📊 JSONB Columns:\n')
  
  const { data: servicesWithJsonb } = await supabase
    .from('services')
    .select('id, location_service_areas')
    .not('location_service_areas', 'is', null)
    .limit(3)

  if (servicesWithJsonb && servicesWithJsonb.length > 0) {
    console.log('   services.location_service_areas:')
    servicesWithJsonb.forEach((s: any) => {
      console.log(`      Service ${s.id}: ${JSON.stringify(s.location_service_areas)}`)
    })
  } else {
    console.log('   services.location_service_areas: No data')
  }

  const { data: verificationsWithJsonb } = await supabase
    .from('user_verifications')
    .select('id, verification_data')
    .not('verification_data', 'is', null)
    .limit(3)

  if (verificationsWithJsonb && verificationsWithJsonb.length > 0) {
    console.log('   user_verifications.verification_data:')
    verificationsWithJsonb.forEach((v: any) => {
      console.log(`      Verification ${v.id}: ${JSON.stringify(v.verification_data)}`)
    })
  } else {
    console.log('   user_verifications.verification_data: No data')
  }

  console.log('\n' + '='.repeat(70))
}

checkDetails().catch(console.error)



