import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const CHUNK_SIZE = 10000
const PARALLEL_CHUNKS = 10

async function redistributeTo6000Users() {
  const supabase = createAdminClient()
  
  console.log('🚀 REDISTRIBUTING ALL REVIEWS ACROSS 6,000 USERS\n')
  console.log('='.repeat(70))
  
  try {
    // Get total reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    console.log(`Total Reviews: ${totalReviews?.toLocaleString() || 0}\n`)
    
    // Get first 6000 users
    const userIds: string[] = []
    let userOffset = 0
    const userChunkSize = 1000
    const maxUsers = 6000
    
    console.log('Fetching first 6,000 users...')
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
    
    console.log(`✅ Found ${userIds.length.toLocaleString()} users\n`)
    console.log('Starting redistribution...\n')
    
    // Process reviews in parallel chunks
    let offset = 0
    let globalIndex = 0
    let totalProcessed = 0
    const startTime = Date.now()
    
    while (offset < (totalReviews || 0)) {
      // Fetch multiple chunks in parallel
      const chunkPromises: Promise<any>[] = []
      
      for (let i = 0; i < PARALLEL_CHUNKS && (offset + i * CHUNK_SIZE) < (totalReviews || 0); i++) {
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
        
        // Update each review in parallel batches
        const updateBatches: Promise<any>[] = []
        const batchSize = 500
        
        for (let i = 0; i < reviewsChunk.length; i += batchSize) {
          const batch = reviewsChunk.slice(i, i + batchSize)
          const batchUpdates = batch.map((review: any) => {
            const userIndex = globalIndex % userIds.length
            globalIndex++
            return supabase
              .from('reviews')
              .update({ user_id: userIds[userIndex] })
              .eq('id', review.id)
          })
          updateBatches.push(Promise.all(batchUpdates))
        }
        
        await Promise.all(updateBatches)
        return reviewsChunk.length
      })
      
      const updateResults = await Promise.all(updatePromises)
      const processed = updateResults.reduce((sum, count) => sum + count, 0)
      totalProcessed += processed
      
      const percent = Math.round((totalProcessed / (totalReviews || 1)) * 100)
      const remaining = (totalReviews || 0) - totalProcessed
      const elapsed = (Date.now() - startTime) / 1000
      const rate = totalProcessed / elapsed
      const estimatedRemaining = remaining / rate
      const minutes = Math.floor(estimatedRemaining / 60)
      const seconds = Math.floor(estimatedRemaining % 60)
      
      console.log(`   ✅ ${totalProcessed.toLocaleString()}/${totalReviews?.toLocaleString() || 0} (${percent}%) | Remaining: ${remaining.toLocaleString()} | Est. time: ${minutes}m ${seconds}s`)
      
      offset += PARALLEL_CHUNKS * CHUNK_SIZE
    }
    
    console.log(`\n✅ Redistribution complete!`)
    console.log(`   Processed: ${totalProcessed.toLocaleString()} reviews`)
    console.log(`   Distributed across: ${userIds.length.toLocaleString()} users`)
    console.log(`   Average: ${Math.round(totalProcessed / userIds.length).toLocaleString()} reviews per user`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

redistributeTo6000Users()

