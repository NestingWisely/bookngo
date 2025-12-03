import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkUsersAndServices() {
  const supabase = createAdminClient()

  console.log('='.repeat(70))
  console.log('📊 CHECKING USERS AND SERVICES\n')

  // Get total users
  const { count: userCount, error: userError } = await supabase
    .from('users')
    .select('*', { count: 'exact', head: true })

  if (userError) {
    console.error('❌ Error fetching users:', userError)
    process.exit(1)
  }

  console.log(`Total users: ${userCount}\n`)

  // Get total services
  const { count: serviceCount, error: serviceError } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })

  if (serviceError) {
    console.error('❌ Error fetching services:', serviceError)
    process.exit(1)
  }

  console.log(`Total services: ${serviceCount}\n`)

  // Get current reviews
  const { count: reviewCount, error: reviewError } = await supabase
    .from('reviews')
    .select('*', { count: 'exact', head: true })

  if (reviewError) {
    console.error('❌ Error fetching reviews:', reviewError)
    process.exit(1)
  }

  console.log(`Current reviews: ${reviewCount}\n`)

  // Calculate target reviews
  const minReviewsPerService = 4
  const maxReviewsPerService = 7
  const avgReviewsPerService = (minReviewsPerService + maxReviewsPerService) / 2
  const targetTotalReviews = Math.floor(serviceCount! * avgReviewsPerService)

  console.log('='.repeat(70))
  console.log('📐 TARGET DISTRIBUTION:\n')
  console.log(`  Reviews per service: ${minReviewsPerService}-${maxReviewsPerService} (avg: ${avgReviewsPerService})`)
  console.log(`  Target total reviews: ~${targetTotalReviews}`)
  console.log(`  Reviews per user: ~${Math.floor(targetTotalReviews / userCount!)}`)
  console.log('='.repeat(70))

  return {
    userCount: userCount || 0,
    serviceCount: serviceCount || 0,
    reviewCount: reviewCount || 0,
    targetTotalReviews
  }
}

checkUsersAndServices().catch(console.error)

