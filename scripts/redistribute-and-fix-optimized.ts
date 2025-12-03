import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const CHUNK_SIZE = 10000 // Process 10K records at a time
const PARALLEL_CHUNKS = 10 // Process 10 chunks in parallel
const BULK_UPDATE_SIZE = 1000 // Bulk update 1000 records at once

async function bulkUpdateReviews(
  supabase: any,
  updates: Array<{ id: string; service_id?: string; user_id?: string }>,
  stepName: string,
  totalProcessed: number,
  totalItems: number
) {
  // Process updates in parallel batches
  const batches: Array<Array<{ id: string; service_id?: string; user_id?: string }>> = []
  for (let i = 0; i < updates.length; i += BULK_UPDATE_SIZE) {
    batches.push(updates.slice(i, i + BULK_UPDATE_SIZE))
  }

  // Process batches in parallel
  const results = await Promise.allSettled(
    batches.map(async (batch) => {
      // Group by update type for efficiency
      const serviceIdUpdates = batch.filter(u => u.service_id).map(u => ({ id: u.id, service_id: u.service_id }))
      const userIdUpdates = batch.filter(u => u.user_id).map(u => ({ id: u.id, user_id: u.user_id }))

      const promises: Promise<any>[] = []

      if (serviceIdUpdates.length > 0) {
        // Bulk update service_id
        for (const update of serviceIdUpdates) {
          promises.push(
            supabase
              .from('reviews')
              .update({ service_id: update.service_id })
              .eq('id', update.id)
          )
        }
      }

      if (userIdUpdates.length > 0) {
        // Bulk update user_id
        for (const update of userIdUpdates) {
          promises.push(
            supabase
              .from('reviews')
              .update({ user_id: update.user_id })
              .eq('id', update.id)
          )
        }
      }

      await Promise.all(promises)
      return batch.length
    })
  )

  const successCount = results.reduce((sum, result) => {
    if (result.status === 'fulfilled') {
      return sum + result.value
    }
    return sum
  }, 0)

  const currentProcessed = totalProcessed + successCount
  const percentComplete = Math.round((currentProcessed / totalItems) * 100)
  const remaining = totalItems - currentProcessed

  console.log(`   ✅ ${stepName}: ${currentProcessed.toLocaleString()}/${totalItems.toLocaleString()} (${percentComplete}%) | Remaining: ${remaining.toLocaleString()}`)

  return successCount
}

async function redistributeAndFixOptimized() {
  const supabase = createAdminClient()
  
  console.log('🚀 REDISTRIBUTING REVIEWS AND FIXING ORPHANED RECORDS (OPTIMIZED)\n')
  console.log('='.repeat(70))
  console.log(`⚙️  Processing ${PARALLEL_CHUNKS} chunks in parallel, ${CHUNK_SIZE} records per chunk\n`)
  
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
    
    console.log(`   ✅ Found ${totalReviews?.toLocaleString() || 0} reviews and ${totalServices?.toLocaleString() || 0} services`)
    
    // Get all service IDs in batches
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
    console.log(`   📊 Starting to process ${totalReviews?.toLocaleString() || 0} reviews across ${serviceCount.toLocaleString()} services...\n`)
    
    // Process reviews in parallel chunks
    let offset = 0
    let globalReviewIndex = 0
    let totalProcessed = 0
    
    while (offset < (totalReviews || 0)) {
      // Fetch multiple chunks in parallel
      const chunkPromises: Promise<any>[] = []
      const chunkOffsets: number[] = []
      
      for (let i = 0; i < PARALLEL_CHUNKS && (offset + i * CHUNK_SIZE) < (totalReviews || 0); i++) {
        const chunkOffset = offset + i * CHUNK_SIZE
        chunkOffsets.push(chunkOffset)
        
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
      const updatePromises = chunkResults.map(async (result, chunkIndex) => {
        const reviewsChunk = result.data || []
        if (reviewsChunk.length === 0) return 0
        
        const updates = reviewsChunk.map((review: any) => {
          const serviceIndex = globalReviewIndex % serviceCount
          globalReviewIndex++
          return {
            id: review.id,
            service_id: serviceIds[serviceIndex]
          }
        })
        
        return bulkUpdateReviews(
          supabase,
          updates,
          'STEP 1 (Reviews→Services)',
          totalProcessed + chunkIndex * CHUNK_SIZE,
          totalReviews || 0
        )
      })
      
      const updateResults = await Promise.all(updatePromises)
      const successCount = updateResults.reduce((sum, count) => sum + count, 0)
      
      stats.reviewsRedistributed += successCount
      totalProcessed += chunkResults.reduce((sum, r) => sum + (r.data?.length || 0), 0)
      offset += PARALLEL_CHUNKS * CHUNK_SIZE
    }
    
    console.log(`\n   ✅ STEP 1 COMPLETE: ${stats.reviewsRedistributed.toLocaleString()} reviews redistributed across services\n`)
    
    // ========================================================================
    // STEP 2: REDISTRIBUTE REVIEWS ACROSS FIRST 6,000 USERS
    // ========================================================================
    console.log('📋 STEP 2: Redistributing Reviews Across First 6,000 Users')
    console.log('   🔍 Getting first 6,000 user IDs...')
    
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
    console.log(`   ✅ Found ${userCount.toLocaleString()} users`)
    console.log(`   📊 Starting to process ${totalReviews?.toLocaleString() || 0} reviews across ${userCount.toLocaleString()} users...\n`)
    
    // Process reviews in parallel chunks
    offset = 0
    globalReviewIndex = 0
    totalProcessed = 0
    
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
      const updatePromises = chunkResults.map(async (result, chunkIndex) => {
        const reviewsChunk = result.data || []
        if (reviewsChunk.length === 0) return 0
        
        const updates = reviewsChunk.map((review: any) => {
          const userIndex = globalReviewIndex % userCount
          globalReviewIndex++
          return {
            id: review.id,
            user_id: userIds[userIndex]
          }
        })
        
        return bulkUpdateReviews(
          supabase,
          updates,
          'STEP 2 (Reviews→Users)',
          totalProcessed + chunkIndex * CHUNK_SIZE,
          totalReviews || 0
        )
      })
      
      const updateResults = await Promise.all(updatePromises)
      offset += PARALLEL_CHUNKS * CHUNK_SIZE
    }
    
    console.log(`\n   ✅ STEP 2 COMPLETE: Reviews redistributed across users\n`)
    
    // ========================================================================
    // STEP 3: DISTRIBUTE SERVICES ACROSS 6,000 USERS
    // ========================================================================
    console.log('📋 STEP 3: Distributing Services Across 6,000 Users')
    console.log('   🔍 Getting first 6,000 users...')
    
    const targetUserIds: string[] = []
    let targetUserOffset = 0
    const targetUserChunkSize = 1000
    
    while (targetUserIds.length < maxUsers) {
      const remaining = maxUsers - targetUserIds.length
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
    
    console.log(`   ✅ Found ${targetUserIds.length.toLocaleString()} target users`)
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
    
    // Process services in parallel batches
    const serviceBatches: Array<Array<{ id: string }>> = []
    for (let i = 0; i < orphanedServices.length; i += BULK_UPDATE_SIZE) {
      serviceBatches.push(orphanedServices.slice(i, i + BULK_UPDATE_SIZE))
    }
    
    // Process batches in parallel
    const serviceUpdatePromises = serviceBatches.map(async (batch, batchIndex) => {
      const updates = batch.map((service, index) => {
        const userIndex = (batchIndex * BULK_UPDATE_SIZE + index) % targetUserIds.length
        return {
          id: service.id,
          user_id: targetUserIds[userIndex]
        }
      })
      
      // Bulk update services
      const updatePromises = updates.map(update =>
        supabase
          .from('services')
          .update({ user_id: update.user_id })
          .eq('id', update.id)
      )
      
      await Promise.all(updatePromises)
      
      const processed = (batchIndex + 1) * BULK_UPDATE_SIZE
      const percent = Math.round((processed / orphanedCount) * 100)
      const remaining = orphanedCount - processed
      
      if (batchIndex % 10 === 0 || batchIndex === serviceBatches.length - 1) {
        console.log(`   ✅ STEP 3 (Services→Users): ${processed.toLocaleString()}/${orphanedCount.toLocaleString()} (${percent}%) | Remaining: ${remaining.toLocaleString()}`)
      }
      
      return batch.length
    })
    
    const serviceResults = await Promise.all(serviceUpdatePromises)
    stats.servicesDistributed = serviceResults.reduce((sum, count) => sum + count, 0)
    
    console.log(`\n   ✅ STEP 3 COMPLETE: ${stats.servicesDistributed.toLocaleString()} services distributed across 6,000 users\n`)
    
    // ========================================================================
    // FINAL SUMMARY
    // ========================================================================
    console.log('='.repeat(70))
    console.log('\n📊 FINAL SUMMARY:')
    console.log(`   ✅ Reviews redistributed: ${stats.reviewsRedistributed.toLocaleString()}`)
    console.log(`   ✅ Services distributed: ${stats.servicesDistributed.toLocaleString()}`)
    console.log(`   📈 Total records processed: ${(stats.reviewsRedistributed + stats.servicesDistributed).toLocaleString()}`)
    console.log('\n' + '='.repeat(70))
    console.log('🎉 OPTIMIZED PROCESSING COMPLETE!')
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

redistributeAndFixOptimized()

