import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkReviewDistribution() {
  const supabase = createAdminClient()
  
  try {
    // Get all reviews with user_id
    const { data: allReviews } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
    
    // Count reviews per user
    const userReviewCounts = new Map<string, number>()
    allReviews?.forEach(r => {
      if (r.user_id) {
        userReviewCounts.set(r.user_id, (userReviewCounts.get(r.user_id) || 0) + 1)
      }
    })
    
    // Get total users
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    // Get first 6000 users
    const { data: first6000Users } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .limit(6000)
    
    const first6000UserIds = new Set(first6000Users?.map(u => u.id) || [])
    
    // Count how many of the first 6000 users have reviews
    let usersWithReviews = 0
    let usersWithoutReviews = 0
    
    first6000UserIds.forEach(userId => {
      if (userReviewCounts.has(userId)) {
        usersWithReviews++
      } else {
        usersWithoutReviews++
      }
    })
    
    const sortedCounts = Array.from(userReviewCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
    
    console.log('📊 REVIEW DISTRIBUTION ANALYSIS\n')
    console.log('='.repeat(70))
    console.log(`Total Reviews: ${allReviews?.length || 0}`)
    console.log(`Unique Users with Reviews: ${userReviewCounts.size}`)
    console.log(`Total Users in DB: ${totalUsers || 0}`)
    console.log(`First 6,000 Users Available: ${first6000UserIds.size}`)
    console.log(`\nFirst 6,000 Users:`)
    console.log(`   Users WITH reviews: ${usersWithReviews}`)
    console.log(`   Users WITHOUT reviews: ${usersWithoutReviews}`)
    console.log(`\nTop 10 Users by Review Count:`)
    sortedCounts.forEach(([userId, count], index) => {
      console.log(`   ${index + 1}. User ${userId.substring(0, 8)}... : ${count} reviews`)
    })
    
    const avgReviewsPerUser = userReviewCounts.size > 0 
      ? Math.round((allReviews?.length || 0) / userReviewCounts.size) 
      : 0
    const expectedAvgPer6000 = first6000UserIds.size > 0
      ? Math.round((allReviews?.length || 0) / first6000UserIds.size)
      : 0
    
    console.log(`\nCurrent Average: ${avgReviewsPerUser} reviews per user (across ${userReviewCounts.size} users)`)
    console.log(`Expected Average: ${expectedAvgPer6000} reviews per user (across 6,000 users)`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkReviewDistribution()

