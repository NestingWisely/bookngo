import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkReviewsUserIdCount() {
  const supabase = createAdminClient()
  
  try {
    // Total reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    // Reviews with user_id
    const { count: reviewsWithUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    // Reviews without user_id
    const { count: reviewsWithoutUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .is('user_id', null)
    
    console.log('📊 REVIEWS TABLE - user_id STATUS\n')
    console.log('='.repeat(60))
    console.log(`Total Reviews: ${totalReviews || 0}`)
    console.log(`Reviews WITH user_id: ${reviewsWithUserId || 0}`)
    console.log(`Reviews WITHOUT user_id: ${reviewsWithoutUserId || 0}`)
    console.log(`Percentage with user_id: ${totalReviews ? Math.round(((reviewsWithUserId || 0) / totalReviews) * 100) : 0}%`)
    console.log('='.repeat(60))
    
    // Get count of unique user_ids
    const { data: uniqueUserIds } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
    
    const uniqueUserIdsSet = new Set(uniqueUserIds?.map(r => r.user_id).filter(Boolean) || [])
    
    console.log(`\nUnique user_ids in reviews: ${uniqueUserIdsSet.size}`)
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkReviewsUserIdCount()

