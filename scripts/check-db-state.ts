import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkState() {
  const supabase = createAdminClient()
  
  console.log('🔍 CHECKING DATABASE STATE\n')
  console.log('='.repeat(70))
  
  // Check reviews
  console.log('\n📊 REVIEWS TABLE:')
  const { data: reviewsSample } = await supabase
    .from('reviews')
    .select('id, user_id, service_id')
    .limit(10)
  
  console.log(`   Sample reviews: ${reviewsSample?.length || 0}`)
  if (reviewsSample && reviewsSample.length > 0) {
    const withUserId = reviewsSample.filter(r => r.user_id).length
    const withoutUserId = reviewsSample.filter(r => !r.user_id).length
    console.log(`   With user_id: ${withUserId}/${reviewsSample.length}`)
    console.log(`   Without user_id: ${withoutUserId}/${reviewsSample.length}`)
    console.log(`   Sample: ${JSON.stringify(reviewsSample[0])}`)
  }
  
  // Check how many reviews have user_id
  let reviewsWithUserId = 0
  let reviewsWithoutUserId = 0
  let offset = 0
  
  while (offset < 10000) {
    const { data: batch } = await supabase
      .from('reviews')
      .select('user_id')
      .range(offset, offset + 999)
    
    if (!batch || batch.length === 0) break
    
    reviewsWithUserId += batch.filter(r => r.user_id).length
    reviewsWithoutUserId += batch.filter(r => !r.user_id).length
    
    offset += 1000
  }
  
  console.log(`\n   First 10K reviews:`)
  console.log(`   With user_id: ${reviewsWithUserId}`)
  console.log(`   Without user_id: ${reviewsWithoutUserId}`)
  
  // Check unique user_ids in reviews
  const { data: userReviews } = await supabase
    .from('reviews')
    .select('user_id')
    .not('user_id', 'is', null)
    .limit(10000)
  
  const uniqueUsers = new Set(userReviews?.map(r => r.user_id).filter(Boolean) || [])
  console.log(`\n   Unique users with reviews (from first 10K): ${uniqueUsers.size}`)
  
  // Check users table
  console.log('\n👥 USERS TABLE:')
  const { data: usersSample } = await supabase
    .from('users')
    .select('id')
    .limit(10)
  console.log(`   Sample users: ${usersSample?.length || 0}`)
  
  console.log('\n' + '='.repeat(70))
}

checkState().catch(console.error)

