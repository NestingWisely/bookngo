import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const CHUNK_SIZE = 10000
const PARALLEL_CHUNKS = 20
const UPDATE_BATCH_SIZE = 500
const TARGET_USERS = 6000

async function processChunk(
  supabase: ReturnType<typeof createAdminClient>,
  lastId: string | null,
  chunkSize: number,
  users: string[],
  globalIndex: { value: number }
): Promise<{ processed: number; lastId: string | null }> {
  try {
    let query = supabase
      .from('reviews')
      .select('id')
      .order('id')
      .limit(chunkSize)
    
    if (lastId) {
      query = query.gt('id', lastId)
    }
    
    const { data: reviews, error: fetchError } = await query
    
    if (fetchError || !reviews || reviews.length === 0) {
      return { processed: 0, lastId: null }
    }
    
    await updateReviews(supabase, reviews, users, globalIndex)
    
    const newLastId = reviews[reviews.length - 1].id
    return { processed: reviews.length, lastId: newLastId }
  } catch (error: any) {
    console.error(`   Chunk error:`, error.message)
    return { processed: 0, lastId: null }
  }
}

async function updateReviews(
  supabase: ReturnType<typeof createAdminClient>,
  reviews: { id: string }[],
  users: string[],
  globalIndex: { value: number }
): Promise<number> {
  // Update in batches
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

async function fixDistribution() {
  const supabase = createAdminClient()
  
  console.log('🔧 FIXING REVIEW DISTRIBUTION ACROSS 6,000 USERS\n')
  console.log('='.repeat(70))
  
  // Get 6,000 users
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
    
    if (usersError || !usersChunk || usersChunk.length === 0) break
    
    users.push(...usersChunk.map(u => u.id))
    userOffset += chunkSize
    
    if (usersChunk.length < chunkSize) break
  }
  
  if (users.length === 0) {
    console.error('❌ No users found')
    process.exit(1)
  }
  
  console.log(`✅ Found ${users.length.toLocaleString()} users\n`)
  console.log('='.repeat(70))
  console.log('Starting redistribution...\n')
  
  // Process all reviews using cursor-based pagination (sequential to avoid gaps)
  let lastId: string | null = null
  let totalProcessed = 0
  const globalIndex = { value: 0 }
  const startTime = Date.now()
  let consecutiveEmptyBatches = 0
  const MAX_EMPTY_BATCHES = 3
  
  while (true) {
    // Process one chunk at a time using cursor
    const result = await processChunk(supabase, lastId, CHUNK_SIZE, users, globalIndex)
    
    if (result.processed === 0) {
      consecutiveEmptyBatches++
      if (consecutiveEmptyBatches >= MAX_EMPTY_BATCHES) {
        console.log('✅ No more reviews to process')
        break
      }
    } else {
      consecutiveEmptyBatches = 0
      lastId = result.lastId
      totalProcessed += result.processed
      
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
      const rate = totalProcessed > 0 ? totalProcessed / (Date.now() - startTime) * 1000 : 0
      
      console.log(`✅ Processed: ${totalProcessed.toLocaleString()} reviews | Elapsed: ${elapsed}s | Rate: ${rate.toFixed(0)}/s`)
    }
    
    // Small delay
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  
  console.log('\n' + '='.repeat(70))
  console.log('✅ REDISTRIBUTION COMPLETE!')
  console.log(`Total processed: ${totalProcessed.toLocaleString()} reviews`)
  console.log(`Distributed across: ${users.length.toLocaleString()} users`)
  console.log(`Average: ${Math.round(totalProcessed / users.length).toLocaleString()} reviews per user`)
  console.log(`Time: ${((Date.now() - startTime) / 1000).toFixed(0)}s`)
  console.log('='.repeat(70))
}

fixDistribution().catch(console.error)

