import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function countUsersWithReviews() {
  const supabase = createAdminClient()
  
  try {
    // Get all reviews with user_id
    const { data: allReviews } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
    
    // Count unique users
    const uniqueUsers = new Set(allReviews?.map(r => r.user_id).filter(Boolean) || [])
    const uniqueUsersCount = uniqueUsers.size
    
    // Total reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    // Reviews with user_id
    const { count: reviewsWithUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    // Total users in system
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    console.log('📊 USERS WITH REVIEWS ANALYSIS\n')
    console.log('='.repeat(70))
    console.log(`Total Reviews: ${totalReviews || 0}`)
    console.log(`Reviews with user_id: ${reviewsWithUserId || 0}`)
    console.log(`Unique Users who wrote reviews: ${uniqueUsersCount}`)
    console.log(`Total Users in system: ${totalUsers || 0}`)
    console.log(`Users who have NOT written reviews: ${(totalUsers || 0) - uniqueUsersCount}`)
    console.log(`Average reviews per user: ${((reviewsWithUserId || 0) / (uniqueUsersCount || 1)).toFixed(2)}`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
  }
}

countUsersWithReviews()

