import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const CHUNK_SIZE = 10000 // Process 10K reviews per chunk
const PARALLEL_CHUNKS = 20 // Process 20 chunks in parallel (200K reviews at once)
const UPDATE_BATCH_SIZE = 500 // Update 500 reviews per batch within each chunk
const TARGET_USERS = 6000

async function processChunk(
  supabase: ReturnType<typeof createAdminClient>,
  chunkOffset: number,
  chunkSize: number,
  users: string[],
  globalIndex: { value: number }
): Promise<number> {
  // Fetch chunk
  const { data: reviews, error: fetchError } = await supabase
    .from('reviews')
    .select('id')
    .order('id')
    .range(chunkOffset, chunkOffset + chunkSize - 1)
  
  if (fetchError || !reviews || reviews.length === 0) {
    return 0
  }
  
  // Process updates in smaller batches to avoid timeouts
  const updateBatches: Promise<any>[] = []
  
  for (let i = 0; i < reviews.length; i += UPDATE_BATCH_SIZE) {
    const batch = reviews.slice(i, i + UPDATE_BATCH_SIZE)
    const batchUpdates = batch.map((review) => {
      const userIndex = globalIndex.value % users.length
      globalIndex.value++
      return supabase
        .from('reviews')
        .update({ user_id: users[userIndex] })
        .eq('id', review.id)
    })
    updateBatches.push(Promise.all(batchUpdates))
  }
  
  await Promise.all(updateBatches)
  return reviews.length
}

async function redistributeReviews() {
  const supabase = createAdminClient()
  
  console.log('🚀 REDISTRIBUTING REVIEWS ACROSS 6,000 USERS (OPTIMIZED)\n')
  console.log('='.repeat(70))
  console.log(`⚙️  Processing ${PARALLEL_CHUNKS} chunks in parallel, ${CHUNK_SIZE} reviews per chunk\n`)
  
  // Step 1: Get first 6,000 users (in batches to overcome 1000 limit)
  console.log('📋 Fetching 6,000 users...')
  const users: string[] = []
  let userOffset = 0
  const userChunkSize = 1000
  
  while (users.length < TARGET_USERS) {
    const remaining = TARGET_USERS - users.length
    const chunkSize = Math.min(userChunkSize, remaining)
    
    const { data: usersChunk, error: usersError } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .range(userOffset, userOffset + chunkSize - 1)
    
    if (usersError) {
      console.error('❌ Failed to fetch users:', usersError.message)
      process.exit(1)
    }
    
    if (!usersChunk || usersChunk.length === 0) break
    
    users.push(...usersChunk.map(u => u.id))
    userOffset += chunkSize
    
    if (usersChunk.length < chunkSize) break
  }
  
  if (users.length === 0) {
    console.error('❌ No users found')
    process.exit(1)
  }
  
  console.log(`✅ Found ${users.length.toLocaleString()} users\n`)
  
  // Step 2: Skip counting - just process until we run out of reviews
  console.log('📊 Starting redistribution (will process until no more reviews found)...\n')
  console.log('='.repeat(70))
  console.log('Starting parallel redistribution...\n')
  
  // Step 3: Process reviews in parallel chunks - continue until empty batches
  let offset = 0
  let totalProcessed = 0
  const globalIndex = { value: 0 }
  const startTime = Date.now()
  let consecutiveEmptyBatches = 0
  const MAX_EMPTY_BATCHES = 3 // Stop after 3 consecutive empty batches
  
  while (true) {
    // Create parallel chunk promises
    const chunkPromises: Promise<number>[] = []
    
    for (let i = 0; i < PARALLEL_CHUNKS; i++) {
      const chunkOffset = offset + i * CHUNK_SIZE
      chunkPromises.push(
        processChunk(supabase, chunkOffset, CHUNK_SIZE, users, globalIndex)
      )
    }
    
    // Process all chunks in parallel
    const results = await Promise.allSettled(chunkPromises)
    
    // Count successful updates
    const processed = results.reduce((sum, result) => {
      if (result.status === 'fulfilled') {
        return sum + result.value
      } else {
        console.error('❌ Chunk failed:', result.reason?.message || 'Unknown error')
        return sum
      }
    }, 0)
    
    if (processed === 0) {
      consecutiveEmptyBatches++
      if (consecutiveEmptyBatches >= MAX_EMPTY_BATCHES) {
        console.log('✅ No more reviews to process')
        break
      }
    } else {
      consecutiveEmptyBatches = 0
    }
    
    totalProcessed += processed
    
    // Progress update
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
    const rate = totalProcessed > 0 ? totalProcessed / (Date.now() - startTime) * 1000 : 0
    
    console.log(`✅ Processed: ${totalProcessed.toLocaleString()} reviews | Elapsed: ${elapsed}s | Rate: ${rate.toFixed(0)}/s`)
    
    offset += PARALLEL_CHUNKS * CHUNK_SIZE
    
    // Small delay to avoid overwhelming the database
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  console.log('\n' + '='.repeat(70))
  console.log('✅ REDISTRIBUTION COMPLETE!')
  console.log(`Total processed: ${totalProcessed.toLocaleString()} reviews`)
  console.log(`Distributed across: ${users.length.toLocaleString()} users`)
  console.log(`Average: ${Math.round(totalProcessed / users.length).toLocaleString()} reviews per user`)
  console.log(`Time: ${((Date.now() - startTime) / 1000).toFixed(0)}s`)
  console.log('='.repeat(70))
}

redistributeReviews().catch(console.error)

