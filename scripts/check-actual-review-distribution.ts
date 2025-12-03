import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkActualDistribution() {
  const supabase = createAdminClient()
  
  console.log('🔍 CHECKING ACTUAL REVIEW DISTRIBUTION\n')
  console.log('='.repeat(70))
  
  try {
    // Get total reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    console.log(`Total Reviews: ${totalReviews?.toLocaleString() || 0}`)
    
    // Get first 6000 users
    const userIds: string[] = []
    let userOffset = 0
    const userChunkSize = 1000
    const maxUsers = 6000
    
    while (userIds.length < maxUsers) {
      const remaining = maxUsers - userIds.length
      const chunkSize = Math.min(userChunkSize, remaining)
      
      const { data: usersChunk } = await supabase
        .from('users')
        .select('id')
        .order('id')
        .range(userOffset, userOffset + chunkSize - 1)
      
      if (!usersChunk || usersChunk.length === 0) break
      
      userIds.push(...usersChunk.map(u => u.id))
      userOffset += chunkSize
      
      if (usersChunk.length < chunkSize) break
    }
    
    console.log(`First 6,000 Users Available: ${userIds.length.toLocaleString()}\n`)
    
    // Check distribution by sampling reviews in batches
    let offset = 0
    const sampleSize = 10000
    const userReviewCounts = new Map<string, number>()
    let samplesChecked = 0
    
    console.log('Sampling reviews to check distribution...')
    
    while (offset < (totalReviews || 0) && samplesChecked < 100000) {
      const { data: reviewsChunk } = await supabase
        .from('reviews')
        .select('user_id')
        .not('user_id', 'is', null)
        .in('user_id', userIds)
        .range(offset, offset + sampleSize - 1)
      
      if (!reviewsChunk || reviewsChunk.length === 0) break
      
      reviewsChunk.forEach(r => {
        if (r.user_id) {
          userReviewCounts.set(r.user_id, (userReviewCounts.get(r.user_id) || 0) + 1)
        }
      })
      
      samplesChecked += reviewsChunk.length
      offset += sampleSize
      
      if (reviewsChunk.length < sampleSize) break
    }
    
    const usersWithReviews = userReviewCounts.size
    const usersWithoutReviews = userIds.length - usersWithReviews
    const avgReviewsPerUser = usersWithReviews > 0 
      ? Math.round(samplesChecked / usersWithReviews) 
      : 0
    const expectedAvg = userIds.length > 0
      ? Math.round((totalReviews || 0) / userIds.length)
      : 0
    
    console.log(`\n📊 DISTRIBUTION STATUS:`)
    console.log(`   Users WITH reviews: ${usersWithReviews.toLocaleString()}`)
    console.log(`   Users WITHOUT reviews: ${usersWithoutReviews.toLocaleString()}`)
    console.log(`   Current Average: ${avgReviewsPerUser} reviews per user`)
    console.log(`   Expected Average: ${expectedAvg} reviews per user`)
    console.log(`   Coverage: ${Math.round((usersWithReviews / userIds.length) * 100)}% of 6,000 users`)
    
    // Show top users
    const sortedCounts = Array.from(userReviewCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
    
    console.log(`\n   Top 10 Users by Review Count:`)
    sortedCounts.forEach(([userId, count], index) => {
      console.log(`   ${index + 1}. User ${userId.substring(0, 8)}... : ${count.toLocaleString()} reviews`)
    })
    
    console.log('\n' + '='.repeat(70))
    
    if (usersWithReviews < userIds.length * 0.8) {
      console.log(`\n⚠️  WARNING: Reviews are NOT properly distributed!`)
      console.log(`   Only ${usersWithReviews} of ${userIds.length} users have reviews`)
      console.log(`   Need to redistribute across all 6,000 users`)
      return false
    } else {
      console.log(`\n✅ Reviews are properly distributed!`)
      return true
    }
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
    return false
  }
}

checkActualDistribution()

