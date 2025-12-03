import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const CHUNK_SIZE = 5000 // Process 5K records at a time for better performance
const PARALLEL_BATCH = 200 // Process 200 records in parallel (aggressive parallelization)
const BULK_UPDATE_SIZE = 500 // Bulk update 500 records at once

async function processBatch<T>(
  items: T[],
  processor: (item: T, index: number) => Promise<boolean>,
  stepName: string,
  totalItems: number,
  startOffset: number = 0
): Promise<number> {
  let successCount = 0
  let processed = 0
  const startTime = Date.now()
  const progressInterval = 100 // Show progress every 100 records
  
  for (let i = 0; i < items.length; i += PARALLEL_BATCH) {
    const batch = items.slice(i, i + PARALLEL_BATCH)
    
    const results = await Promise.allSettled(
      batch.map((item, batchIndex) => processor(item, i + batchIndex))
    )
    
    results.forEach((result, batchIndex) => {
      processed++
      const globalProcessed = startOffset + processed
      const globalTotal = totalItems
      const percentComplete = Math.round((globalProcessed / globalTotal) * 100)
      const remaining = globalTotal - globalProcessed
      
      if (result.status === 'fulfilled' && result.value) {
        successCount++
        
        // Show detailed progress every N records, or always for small batches
        if (processed % progressInterval === 0 || items.length < progressInterval) {
          const elapsed = (Date.now() - startTime) / 1000
          const rate = processed / elapsed
          const estimatedRemaining = remaining / rate
          const minutes = Math.floor(estimatedRemaining / 60)
          const seconds = Math.floor(estimatedRemaining % 60)
          
          console.log(`   ✅ ${stepName}: ${globalProcessed.toLocaleString()}/${globalTotal.toLocaleString()} (${percentComplete}%) | Remaining: ${remaining.toLocaleString()} | Est. time: ${minutes}m ${seconds}s`)
        }
      } else if (result.status === 'rejected') {
        console.log(`   ❌ ${stepName}: Record ${globalProcessed}/${globalTotal} - FAILED: ${result.reason?.message || 'Unknown error'}`)
      } else {
        // Only log skipped if it's significant
        if (processed % progressInterval === 0) {
          console.log(`   ⏸️  ${stepName}: ${globalProcessed.toLocaleString()}/${globalTotal.toLocaleString()} (${percentComplete}%) - SKIPPED`)
        }
      }
    })
  }
  
  // Final summary for this batch
  const finalProcessed = startOffset + processed
  const finalPercent = Math.round((finalProcessed / totalItems) * 100)
  const finalRemaining = totalItems - finalProcessed
  
  if (finalRemaining > 0) {
    console.log(`   📊 ${stepName}: Batch complete - ${finalProcessed.toLocaleString()}/${totalItems.toLocaleString()} (${finalPercent}%) | Remaining: ${finalRemaining.toLocaleString()}`)
  } else {
    console.log(`   ✅ ${stepName}: COMPLETE - ${finalProcessed.toLocaleString()}/${totalItems.toLocaleString()} (100%)`)
  }
  
  return successCount
}

async function redistributeAndFixWithProgress() {
  const supabase = createAdminClient()
  
  console.log('🚀 REDISTRIBUTING REVIEWS AND FIXING ORPHANED RECORDS\n')
  console.log('='.repeat(70))
  console.log(`⚙️  Processing ${PARALLEL_BATCH} records in parallel, ${CHUNK_SIZE} per chunk\n`)
  
  const stats = {
    reviewsRedistributed: 0,
    servicesDistributed: 0,
    imagesFixed: 0,
    qualificationsFixed: 0,
    reviewsFixed: 0,
  }
  
  try {
    // ========================================================================
    // STEP 1: REDISTRIBUTE REVIEWS ACROSS ALL SERVICES
    // ========================================================================
    console.log('\n📋 STEP 1: Redistributing Reviews Across All Services')
    console.log('   🔍 Getting counts...')
    
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    console.log(`   ✅ Found ${totalReviews || 0} reviews and ${totalServices || 0} services`)
    console.log(`   🔄 Processing reviews...\n`)
    
    // Get all service IDs ordered (fetch in batches)
    const serviceIds: string[] = []
    let serviceOffset = 0
    const serviceChunkSize = 1000
    
    while (true) {
      const { data: servicesChunk } = await supabase
        .from('services')
        .select('id')
        .order('id')
        .range(serviceOffset, serviceOffset + serviceChunkSize - 1)
      
      if (!servicesChunk || servicesChunk.length === 0) break
      
      serviceIds.push(...servicesChunk.map(s => s.id))
      serviceOffset += serviceChunkSize
      
      if (servicesChunk.length < serviceChunkSize) break
    }
    
    const serviceCount = serviceIds.length
    
    // Process reviews in chunks
    let offset = 0
    let globalReviewIndex = 0
    let totalProcessed = 0
    
    console.log(`   📊 Starting to process ${totalReviews?.toLocaleString() || 0} reviews across ${serviceCount.toLocaleString()} services...\n`)
    
    while (offset < (totalReviews || 0)) {
      const { data: reviewsChunk } = await supabase
        .from('reviews')
        .select('id')
        .order('id')
        .range(offset, offset + CHUNK_SIZE - 1)
      
      if (!reviewsChunk || reviewsChunk.length === 0) break
      
      const successCount = await processBatch(
        reviewsChunk,
        async (review, index) => {
          const serviceIndex = globalReviewIndex % serviceCount
          const serviceId = serviceIds[serviceIndex]
          
          const { error } = await supabase
            .from('reviews')
            .update({ service_id: serviceId })
            .eq('id', review.id)
          
          globalReviewIndex++
          
          if (error) {
            throw new Error(error.message)
          }
          
          return true
        },
        'STEP 1 (Reviews→Services)',
        totalReviews || 0,
        totalProcessed
      )
      
      stats.reviewsRedistributed += successCount
      totalProcessed += reviewsChunk.length
      offset += CHUNK_SIZE
    }
    
    console.log(`\n   ✅ STEP 1 COMPLETE: ${stats.reviewsRedistributed} reviews redistributed across services\n`)
    
    // ========================================================================
    // STEP 2: REDISTRIBUTE REVIEWS ACROSS FIRST 6,000 USERS
    // ========================================================================
    console.log('📋 STEP 2: Redistributing Reviews Across First 6,000 Users')
    console.log('   🔍 Getting first 6,000 user IDs...')
    
    // Fetch first 6,000 users in batches (Supabase default limit is 1000)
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
    
    const userCount = userIds.length
    
    console.log(`   ✅ Found ${userCount} users`)
    console.log(`   🔄 Processing reviews...\n`)
    
    offset = 0
    globalReviewIndex = 0
    totalProcessed = 0
    
    console.log(`   📊 Starting to process ${totalReviews?.toLocaleString() || 0} reviews across ${userCount.toLocaleString()} users...\n`)
    
    while (offset < (totalReviews || 0)) {
      const { data: reviewsChunk } = await supabase
        .from('reviews')
        .select('id')
        .order('id')
        .range(offset, offset + CHUNK_SIZE - 1)
      
      if (!reviewsChunk || reviewsChunk.length === 0) break
      
      const successCount = await processBatch(
        reviewsChunk,
        async (review, index) => {
          const userIndex = globalReviewIndex % userCount
          const userId = userIds[userIndex]
          
          const { error } = await supabase
            .from('reviews')
            .update({ user_id: userId })
            .eq('id', review.id)
          
          globalReviewIndex++
          
          if (error) {
            throw new Error(error.message)
          }
          
          return true
        },
        'STEP 2 (Reviews→Users)',
        totalReviews || 0,
        totalProcessed
      )
      
      totalProcessed += reviewsChunk.length
      offset += CHUNK_SIZE
    }
    
    console.log(`\n   ✅ STEP 2 COMPLETE: Reviews redistributed across users\n`)
    
    // ========================================================================
    // STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
    // ========================================================================
    console.log('📋 STEP 3: Distributing Services Across 6,000 Users')
    console.log('   🔍 Getting first 6,000 users...')
    
    // Fetch first 6000 users in batches
    const targetUserIds: string[] = []
    let targetUserOffset = 0
    const targetUserChunkSize = 1000
    const maxTargetUsers = 6000
    
    while (targetUserIds.length < maxTargetUsers) {
      const remaining = maxTargetUsers - targetUserIds.length
      const chunkSize = Math.min(targetUserChunkSize, remaining)
      
      const { data: usersChunk } = await supabase
        .from('users')
        .select('id')
        .order('id')
        .range(targetUserOffset, targetUserOffset + chunkSize - 1)
      
      if (!usersChunk || usersChunk.length === 0) break
      
      targetUserIds.push(...usersChunk.map(u => u.id))
      targetUserOffset += chunkSize
      
      if (usersChunk.length < chunkSize) break
    }
    
    console.log(`   ✅ Found ${targetUserIds.length} target users`)
    console.log('   🔍 Getting orphaned services...')
    
    // Fetch ALL orphaned services in batches
    const orphanedServices: { id: string }[] = []
    let orphanedOffset = 0
    const orphanedChunkSize = 1000
    
    while (true) {
      const { data: servicesChunk } = await supabase
        .from('services')
        .select('id')
        .is('user_id', null)
        .order('id')
        .range(orphanedOffset, orphanedOffset + orphanedChunkSize - 1)
      
      if (!servicesChunk || servicesChunk.length === 0) break
      
      orphanedServices.push(...servicesChunk)
      orphanedOffset += orphanedChunkSize
      
      if (servicesChunk.length < orphanedChunkSize) break
    }
    
    const orphanedCount = orphanedServices.length
    console.log(`   ✅ Found ${orphanedCount.toLocaleString()} orphaned services`)
    console.log(`   📊 Starting to process ${orphanedCount.toLocaleString()} services across ${targetUserIds.length.toLocaleString()} users...\n`)
    
    if (orphanedServices) {
      const successCount = await processBatch(
        orphanedServices,
        async (service, index) => {
          const userIndex = index % targetUserIds.length
          const userId = targetUserIds[userIndex]
          
          const { error } = await supabase
            .from('services')
            .update({ user_id: userId })
            .eq('id', service.id)
          
          if (error) {
            throw new Error(error.message)
          }
          
          return true
        },
        'STEP 3 (Services→Users)',
        orphanedCount,
        0
      )
      
      stats.servicesDistributed = successCount
    }
    
    console.log(`\n   ✅ STEP 3 COMPLETE: ${stats.servicesDistributed} services distributed across 6,000 users\n`)
    
    // ========================================================================
    // STEP 4: FIX ORPHANED IMAGES
    // ========================================================================
    console.log('📋 STEP 4: Fixing Orphaned Images')
    console.log('   🔍 Getting orphaned images...')
    
    // Fetch ALL orphaned images in batches
    const orphanedImages: { id: string }[] = []
    let imageOffset = 0
    const imageChunkSize = 1000
    
    while (true) {
      const { data: imagesChunk } = await supabase
        .from('images')
        .select('id')
        .is('user_id', null)
        .order('id')
        .range(imageOffset, imageOffset + imageChunkSize - 1)
      
      if (!imagesChunk || imagesChunk.length === 0) break
      
      orphanedImages.push(...imagesChunk)
      imageOffset += imageChunkSize
      
      if (imagesChunk.length < imageChunkSize) break
    }
    
    const orphanedImagesCount = orphanedImages.length
    console.log(`   ✅ Found ${orphanedImagesCount.toLocaleString()} orphaned images`)
    console.log(`   📊 Starting to process ${orphanedImagesCount.toLocaleString()} images...\n`)
    
    if (orphanedImages) {
      const successCount = await processBatch(
        orphanedImages,
        async (image, index) => {
          // Try to find user via reviews
          const { data: imageReviews } = await supabase
            .from('reviews')
            .select('user_id')
            .eq('author_avatar_image_id', image.id)
            .not('user_id', 'is', null)
            .limit(1)
          
          let userId: string | null = null
          
          if (imageReviews && imageReviews.length > 0) {
            userId = imageReviews[0].user_id
          } else {
            // Assign to random user from first 6000
            const randomUserIndex = Math.floor(Math.random() * userIds.length)
            userId = userIds[randomUserIndex]
          }
          
          const { error } = await supabase
            .from('images')
            .update({ user_id: userId })
            .eq('id', image.id)
          
          if (error) {
            throw new Error(error.message)
          }
          
          return true
        },
        'STEP 4 (Images→Users)',
        orphanedImagesCount,
        0
      )
      
      stats.imagesFixed = successCount
    }
    
    console.log(`\n   ✅ STEP 4 COMPLETE: ${stats.imagesFixed} images fixed\n`)
    
    // ========================================================================
    // STEP 5: FIX ORPHANED QUALIFICATIONS
    // ========================================================================
    console.log('📋 STEP 5: Fixing Orphaned Qualifications')
    console.log('   🔍 Getting service owners...')
    
    // Fetch ALL service owners in batches
    const ownerIdsSet = new Set<string>()
    let ownerOffset = 0
    const ownerChunkSize = 1000
    
    while (true) {
      const { data: ownersChunk } = await supabase
        .from('services')
        .select('user_id')
        .not('user_id', 'is', null)
        .range(ownerOffset, ownerOffset + ownerChunkSize - 1)
      
      if (!ownersChunk || ownersChunk.length === 0) break
      
      ownersChunk.forEach(s => {
        if (s.user_id) ownerIdsSet.add(s.user_id)
      })
      
      ownerOffset += ownerChunkSize
      
      if (ownersChunk.length < ownerChunkSize) break
    }
    
    const ownerIds = Array.from(ownerIdsSet)
    
    console.log(`   ✅ Found ${ownerIds.length} service owners`)
    console.log('   🔍 Getting orphaned qualifications...')
    
    // Fetch ALL orphaned qualifications in batches
    const orphanedQualifications: { id: string }[] = []
    let qualOffset = 0
    const qualChunkSize = 1000
    
    while (true) {
      const { data: qualsChunk } = await supabase
        .from('qualifications')
        .select('id')
        .is('user_id', null)
        .order('id')
        .range(qualOffset, qualOffset + qualChunkSize - 1)
      
      if (!qualsChunk || qualsChunk.length === 0) break
      
      orphanedQualifications.push(...qualsChunk)
      qualOffset += qualChunkSize
      
      if (qualsChunk.length < qualChunkSize) break
    }
    
    const orphanedQualsCount = orphanedQualifications.length
    console.log(`   ✅ Found ${orphanedQualsCount.toLocaleString()} orphaned qualifications`)
    console.log(`   📊 Starting to process ${orphanedQualsCount.toLocaleString()} qualifications across ${ownerIds.length.toLocaleString()} owners...\n`)
    
    if (orphanedQualifications && ownerIds.length > 0) {
      const successCount = await processBatch(
        orphanedQualifications,
        async (qualification, index) => {
          const ownerIndex = index % ownerIds.length
          const ownerId = ownerIds[ownerIndex]
          
          const { error } = await supabase
            .from('qualifications')
            .update({ user_id: ownerId })
            .eq('id', qualification.id)
          
          if (error) {
            throw new Error(error.message)
          }
          
          return true
        },
        'STEP 5 (Qualifications→Users)',
        orphanedQualsCount,
        0
      )
      
      stats.qualificationsFixed = successCount
    }
    
    console.log(`\n   ✅ STEP 5 COMPLETE: ${stats.qualificationsFixed} qualifications fixed\n`)
    
    // ========================================================================
    // STEP 6: FIX ORPHANED REVIEWS
    // ========================================================================
    console.log('📋 STEP 6: Fixing Orphaned Reviews')
    console.log('   🔍 Getting orphaned reviews...')
    
    // Fetch ALL orphaned reviews in batches
    const orphanedReviews: { id: string; author: string | null }[] = []
    let orphanedReviewOffset = 0
    const orphanedReviewChunkSize = 1000
    
    while (true) {
      const { data: reviewsChunk } = await supabase
        .from('reviews')
        .select('id, author')
        .is('user_id', null)
        .not('author', 'is', null)
        .range(orphanedReviewOffset, orphanedReviewOffset + orphanedReviewChunkSize - 1)
      
      if (!reviewsChunk || reviewsChunk.length === 0) break
      
      orphanedReviews.push(...reviewsChunk)
      orphanedReviewOffset += orphanedReviewChunkSize
      
      if (reviewsChunk.length < orphanedReviewChunkSize) break
    }
    
    const orphanedReviewsCount = orphanedReviews.length
    console.log(`   ✅ Found ${orphanedReviewsCount.toLocaleString()} orphaned reviews`)
    console.log('   🔍 Building user name map...')
    
    // Build name map - fetch ALL users in batches
    const nameMap = new Map<string, string>()
    let mappingUserOffset = 0
    const mappingUserChunkSize = 1000
    
    while (true) {
      const { data: usersChunk } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .range(mappingUserOffset, mappingUserOffset + mappingUserChunkSize - 1)
      
      if (!usersChunk || usersChunk.length === 0) break
      
      usersChunk.forEach(user => {
        const fullName = `${user.first_name} ${user.last_name}`.trim().toLowerCase()
        if (fullName) {
          nameMap.set(fullName, user.id)
        }
      })
      
      mappingUserOffset += mappingUserChunkSize
      
      if (usersChunk.length < mappingUserChunkSize) break
    }
    
    console.log(`   ✅ Built name map for ${nameMap.size.toLocaleString()} users`)
    console.log(`   📊 Starting to process ${orphanedReviewsCount.toLocaleString()} orphaned reviews...\n`)
    
    if (orphanedReviews) {
      const successCount = await processBatch(
        orphanedReviews,
        async (review, index) => {
          if (review.author) {
            const authorName = review.author.trim().toLowerCase()
            const userId = nameMap.get(authorName)
            
            if (userId) {
              const { error } = await supabase
                .from('reviews')
                .update({ user_id: userId })
                .eq('id', review.id)
              
              if (error) {
                throw new Error(error.message)
              }
              
              return true
            }
          }
          
          return false
        },
        'STEP 6 (Reviews→Users)',
        orphanedReviewsCount,
        0
      )
      
      stats.reviewsFixed = successCount
    }
    
    console.log(`\n   ✅ STEP 6 COMPLETE: ${stats.reviewsFixed} reviews fixed\n`)
    
    // ========================================================================
    // FINAL SUMMARY
    // ========================================================================
    console.log('='.repeat(70))
    console.log('\n📊 FINAL SUMMARY:')
    console.log(`   ✅ Reviews redistributed: ${stats.reviewsRedistributed}`)
    console.log(`   ✅ Services distributed: ${stats.servicesDistributed}`)
    console.log(`   ✅ Images fixed: ${stats.imagesFixed}`)
    console.log(`   ✅ Qualifications fixed: ${stats.qualificationsFixed}`)
    console.log(`   ✅ Reviews fixed: ${stats.reviewsFixed}`)
    console.log(`   📈 Total records processed: ${stats.reviewsRedistributed + stats.servicesDistributed + stats.imagesFixed + stats.qualificationsFixed + stats.reviewsFixed}`)
    console.log('\n' + '='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

redistributeAndFixWithProgress()
