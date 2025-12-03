import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function verifyAndRedistribute() {
  const supabase = createAdminClient()
  
  console.log('🔍 VERIFYING AND REDISTRIBUTING REVIEWS ACROSS 6,000 USERS\n')
  console.log('='.repeat(70))
  
  try {
    // Get total reviews count
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    console.log(`   Total Reviews: ${totalReviews?.toLocaleString() || 0}`)
    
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
    
    console.log(`   Target Users: ${userIds.length.toLocaleString()}`)
    
    // Check current distribution
    const { data: reviewsWithUsers } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
      .in('user_id', userIds)
      .limit(10000) // Sample check
    
    const userReviewMap = new Map<string, number>()
    reviewsWithUsers?.forEach(r => {
      if (r.user_id) {
        userReviewMap.set(r.user_id, (userReviewMap.get(r.user_id) || 0) + 1)
      }
    })
    
    const usersWithReviews = userReviewMap.size
    console.log(`   Current: ${usersWithReviews} users have reviews (should be ~${userIds.length})`)
    
    if (usersWithReviews < userIds.length * 0.9) {
      console.log(`\n   ⚠️  Reviews not properly distributed! Redistributing...\n`)
      
      // Redistribute all reviews across 6,000 users
      let offset = 0
      let globalIndex = 0
      const CHUNK_SIZE = 5000
      const PARALLEL = 10
      
      while (offset < (totalReviews || 0)) {
        // Fetch multiple chunks in parallel
        const chunkPromises: Promise<any>[] = []
        
        for (let i = 0; i < PARALLEL && (offset + i * CHUNK_SIZE) < (totalReviews || 0); i++) {
          const chunkOffset = offset + i * CHUNK_SIZE
          chunkPromises.push(
            supabase
              .from('reviews')
              .select('id')
              .order('id')
              .range(chunkOffset, chunkOffset + CHUNK_SIZE - 1)
          )
        }
        
        const chunkResults = await Promise.all(chunkPromises)
        
        // Process all chunks in parallel
        const updatePromises = chunkResults.map(async (result) => {
          const reviewsChunk = result.data || []
          if (reviewsChunk.length === 0) return 0
          
          // Update each review in parallel
          const reviewUpdates = reviewsChunk.map((review: any) => {
            const userIndex = globalIndex % userIds.length
            globalIndex++
            return supabase
              .from('reviews')
              .update({ user_id: userIds[userIndex] })
              .eq('id', review.id)
          })
          
          await Promise.all(reviewUpdates)
          return reviewsChunk.length
        })
        
        const updateResults = await Promise.all(updatePromises)
        const processed = updateResults.reduce((sum, count) => sum + count, 0)
        
        const percent = Math.round((offset / (totalReviews || 1)) * 100)
        const remaining = (totalReviews || 0) - offset
        
        console.log(`   ✅ Processed ${offset.toLocaleString()}/${totalReviews?.toLocaleString() || 0} (${percent}%) | Remaining: ${remaining.toLocaleString()}`)
        
        offset += PARALLEL * CHUNK_SIZE
      }
      
      console.log(`\n   ✅ Redistribution complete!`)
    } else {
      console.log(`\n   ✅ Reviews already properly distributed!`)
    }
    
    // Final check
    const { data: finalCheck } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
      .in('user_id', userIds)
      .limit(10000)
    
    const finalMap = new Map<string, number>()
    finalCheck?.forEach(r => {
      if (r.user_id) {
        finalMap.set(r.user_id, (finalMap.get(r.user_id) || 0) + 1)
      }
    })
    
    console.log(`\n   📊 Final Distribution: ${finalMap.size} users have reviews`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

verifyAndRedistribute()

