import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const BATCH_SIZE = 1000 // Smaller batches to avoid timeouts
const TARGET_USERS = 6000

async function fixReviews() {
  const supabase = createAdminClient()
  
  console.log('🔧 FIXING REVIEW DISTRIBUTION\n')
  console.log('='.repeat(70))
  
  // Get 6,000 users
  console.log('📋 Fetching 6,000 users...')
  const users: string[] = []
  let userOffset = 0
  
  while (users.length < TARGET_USERS) {
    const { data: usersChunk, error } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .range(userOffset, userOffset + 999)
    
    if (error || !usersChunk || usersChunk.length === 0) break
    
    users.push(...usersChunk.map(u => u.id))
    userOffset += 1000
    
    if (usersChunk.length < 1000) break
  }
  
  if (users.length === 0) {
    console.error('❌ No users found')
    process.exit(1)
  }
  
  console.log(`✅ Found ${users.length.toLocaleString()} users\n`)
  console.log('='.repeat(70))
  console.log('Processing reviews...\n')
  
  // Process reviews using simple cursor with retry logic
  let lastId: string | null = null
  let totalProcessed = 0
  let globalIndex = 0
  const startTime = Date.now()
  let emptyCount = 0
  const MAX_RETRIES = 5
  const RETRY_DELAY = 5000 // 5 seconds
  
  while (emptyCount < 3) {
    let reviews: { id: string }[] | null = null
    let error: any = null
    let retries = 0
    
    // Fetch batch with retry logic
    while (retries < MAX_RETRIES) {
      try {
        let query = supabase
          .from('reviews')
          .select('id')
          .order('id')
          .limit(BATCH_SIZE)
        
        if (lastId) {
          query = query.gt('id', lastId)
        }
        
        const result = await query
        reviews = result.data
        error = result.error
        
        if (!error) break
      } catch (err: any) {
        error = err
        retries++
        if (retries < MAX_RETRIES) {
          console.log(`   ⚠️  Retry ${retries}/${MAX_RETRIES} after error: ${error.message}`)
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY))
        }
      }
    }
    
    if (error) {
      console.error(`❌ Error after ${MAX_RETRIES} retries: ${error.message}`)
      console.log(`   Last processed ID: ${lastId || 'none'}`)
      console.log(`   Total processed so far: ${totalProcessed.toLocaleString()}`)
      break
    }
    
    if (!reviews || reviews.length === 0) {
      emptyCount++
      if (emptyCount >= 3) break
      continue
    }
    
    emptyCount = 0
    
    // Update each review with retry logic
    let updateRetries = 0
    let updateSuccess = false
    
    while (updateRetries < MAX_RETRIES && !updateSuccess) {
      try {
        const updates = reviews.map((review) => {
          const userIndex = globalIndex % users.length
          globalIndex++
          return supabase
            .from('reviews')
            .update({ user_id: users[userIndex] })
            .eq('id', review.id)
        })
        
        await Promise.all(updates)
        updateSuccess = true
      } catch (err: any) {
        updateRetries++
        if (updateRetries < MAX_RETRIES) {
          console.log(`   ⚠️  Update retry ${updateRetries}/${MAX_RETRIES}: ${err.message}`)
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAY))
        } else {
          console.error(`❌ Update failed after ${MAX_RETRIES} retries: ${err.message}`)
          break
        }
      }
    }
    
    if (!updateSuccess) {
      break
    }
    
    totalProcessed += reviews.length
    lastId = reviews[reviews.length - 1].id
    
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(0)
    const rate = totalProcessed > 0 ? totalProcessed / (Date.now() - startTime) * 1000 : 0
    
    console.log(`✅ Processed: ${totalProcessed.toLocaleString()} reviews | Elapsed: ${elapsed}s | Rate: ${rate.toFixed(0)}/s`)
    
    // Small delay
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  
  console.log('\n' + '='.repeat(70))
  console.log('✅ COMPLETE!')
  console.log(`Total processed: ${totalProcessed.toLocaleString()} reviews`)
  console.log(`Distributed across: ${users.length.toLocaleString()} users`)
  console.log(`Average: ${Math.round(totalProcessed / users.length).toLocaleString()} reviews per user`)
  console.log(`Time: ${((Date.now() - startTime) / 1000).toFixed(0)}s`)
  console.log('='.repeat(70))
}

fixReviews().catch(console.error)

