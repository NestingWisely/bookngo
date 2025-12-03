import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

interface FixStats {
  servicesLinked: number
  imagesLinked: number
  qualificationsLinked: number
  reviewsLinked: number
  errors: number
}

// Configuration
const CONCURRENCY_LIMIT = 20 // Process 20 items in parallel
const BATCH_SIZE = 1000 // Fetch 1000 items per batch

// Helper function to process items in parallel batches
async function processInParallel<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  concurrency: number = CONCURRENCY_LIMIT,
  progressCallback?: (processed: number, total: number, linked: number) => void
): Promise<{ success: number; errors: number }> {
  let success = 0
  let errors = 0
  let processed = 0
  
  // Process in chunks
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency)
    
    // Process chunk in parallel
    const results = await Promise.allSettled(
      chunk.map(item => processor(item))
    )
    
    // Count successes and errors
    results.forEach(result => {
      if (result.status === 'fulfilled' && result.value === true) {
        success++
      } else if (result.status === 'rejected') {
        errors++
      }
      processed++
      
      // Report progress
      if (progressCallback && processed % 10 === 0) {
        progressCallback(processed, items.length, success)
      }
    })
  }
  
  return { success, errors }
}

async function fixOrphanedDataViaReviews() {
  const supabase = createAdminClient()
  const stats: FixStats = {
    servicesLinked: 0,
    imagesLinked: 0,
    qualificationsLinked: 0,
    reviewsLinked: 0,
    errors: 0,
  }
  
  console.log('🔧 FIXING ORPHANED DATA VIA REVIEWS TABLE (OPTIMIZED - ALL BATCHES)\n')
  console.log('='.repeat(70))
  console.log(`⚙️  Configuration: ${CONCURRENCY_LIMIT} parallel workers, ${BATCH_SIZE} items per batch\n`)
  
  try {
    // STEP 1: Link Services to Users via Reviews (LOOP UNTIL ALL DONE)
    console.log('\n📋 STEP 1: Linking Services to Users via Reviews...')
    
    let servicesBatchNumber = 0
    let totalServicesProcessed = 0
    
    while (true) {
      servicesBatchNumber++
      console.log(`\n   🔍 Batch ${servicesBatchNumber}: Fetching orphaned services...`)
      
      const { data: orphanedServices, count: orphanedCount } = await supabase
        .from('services')
        .select('id, title, user_id', { count: 'exact' })
        .is('user_id', null)
        .limit(BATCH_SIZE)
      
      if (!orphanedServices || orphanedServices.length === 0) {
        console.log(`   ✅ No more orphaned services found. Moving to next step.`)
        break
      }
      
      const totalOrphaned = orphanedCount || 0
      console.log(`   ✅ Found ${orphanedServices.length} services in this batch (${totalOrphaned} total remaining)`)
      console.log(`   🔄 Processing batch ${servicesBatchNumber} with ${CONCURRENCY_LIMIT} parallel workers...`)
      
      // Pre-fetch all users without services for fallback
      const { data: availableUsers } = await supabase
        .from('users')
        .select('id')
        .not('id', 'in', `(SELECT DISTINCT user_id FROM services WHERE user_id IS NOT NULL)`)
        .limit(100)
      
      const availableUserIds = availableUsers?.map(u => u.id) || []
      let availableUserIndex = 0
      
      const serviceProcessor = async (service: any) => {
        try {
          // Find reviews for this service
          const { data: serviceReviews } = await supabase
            .from('reviews')
            .select('user_id')
            .eq('service_id', service.id)
            .not('user_id', 'is', null)
          
          let userId: string | null = null
          
          if (serviceReviews && serviceReviews.length > 0) {
            // Get the most common reviewer (likely the service owner)
            const userCounts = new Map<string, number>()
            serviceReviews.forEach(review => {
              if (review.user_id) {
                userCounts.set(review.user_id, (userCounts.get(review.user_id) || 0) + 1)
              }
            })
            
            // Find user with most reviews
            let maxCount = 0
            userCounts.forEach((count, uid) => {
              if (count > maxCount) {
                maxCount = count
                userId = uid
              }
            })
          } else if (availableUserIds.length > 0) {
            // Service has no reviews - assign to available user
            userId = availableUserIds[availableUserIndex % availableUserIds.length]
            availableUserIndex++
          }
          
          if (userId) {
            // Verify user exists
            const { data: user } = await supabase
              .from('users')
              .select('id')
              .eq('id', userId)
              .single()
            
            if (user) {
              const { error: updateError } = await supabase
                .from('services')
                .update({ user_id: userId })
                .eq('id', service.id)
              
              if (updateError) {
                throw new Error(`Failed to update: ${updateError.message}`)
              }
              return true
            }
          }
          return false
        } catch (error: any) {
          throw new Error(`Service ${service.id}: ${error.message}`)
        }
      }
      
      const result = await processInParallel(
        orphanedServices,
        serviceProcessor,
        CONCURRENCY_LIMIT,
        (processed, total, linked) => {
          if (processed % 100 === 0 || processed === total) {
            console.log(`   ⏳ Batch ${servicesBatchNumber}: Processed ${processed}/${total} (${linked} linked, ${stats.servicesLinked + linked} total)`)
          }
        }
      )
      
      stats.servicesLinked += result.success
      stats.errors += result.errors
      totalServicesProcessed += orphanedServices.length
      
      console.log(`   ✅ Batch ${servicesBatchNumber} complete: Linked ${result.success} services (${stats.servicesLinked} total, ${result.errors} errors)`)
    }
    
    console.log(`\n   🎉 STEP 1 COMPLETE: Linked ${stats.servicesLinked} services across ${servicesBatchNumber - 1} batches`)
    
    // STEP 2: Link Images to Users via Reviews (LOOP UNTIL ALL DONE)
    console.log('\n📋 STEP 2: Linking Images to Users via Reviews...')
    
    let imagesBatchNumber = 0
    let totalImagesProcessed = 0
    
    while (true) {
      imagesBatchNumber++
      console.log(`\n   🔍 Batch ${imagesBatchNumber}: Fetching orphaned images...`)
      
      const { data: orphanedImages, count: orphanedCount } = await supabase
        .from('images')
        .select('id, url', { count: 'exact' })
        .is('user_id', null)
        .limit(BATCH_SIZE)
      
      if (!orphanedImages || orphanedImages.length === 0) {
        console.log(`   ✅ No more orphaned images found. Moving to next step.`)
        break
      }
      
      const totalOrphaned = orphanedCount || 0
      console.log(`   ✅ Found ${orphanedImages.length} images in this batch (${totalOrphaned} total remaining)`)
      console.log(`   🔄 Processing batch ${imagesBatchNumber} with ${CONCURRENCY_LIMIT} parallel workers...`)
      
      const imageProcessor = async (image: any) => {
        try {
          // Find reviews that use this image as avatar
          const { data: imageReviews } = await supabase
            .from('reviews')
            .select('user_id')
            .eq('author_avatar_image_id', image.id)
            .not('user_id', 'is', null)
            .limit(1)
          
          if (imageReviews && imageReviews.length > 0 && imageReviews[0].user_id) {
            const userId = imageReviews[0].user_id
            
            // Verify user exists
            const { data: user } = await supabase
              .from('users')
              .select('id')
              .eq('id', userId)
              .single()
            
            if (user) {
              const { error: updateError } = await supabase
                .from('images')
                .update({ user_id: userId })
                .eq('id', image.id)
              
              if (updateError) {
                throw new Error(`Failed to update: ${updateError.message}`)
              }
              return true
            }
          }
          return false
        } catch (error: any) {
          throw new Error(`Image ${image.id}: ${error.message}`)
        }
      }
      
      const result = await processInParallel(
        orphanedImages,
        imageProcessor,
        CONCURRENCY_LIMIT,
        (processed, total, linked) => {
          if (processed % 100 === 0 || processed === total) {
            console.log(`   ⏳ Batch ${imagesBatchNumber}: Processed ${processed}/${total} (${linked} linked, ${stats.imagesLinked + linked} total)`)
          }
        }
      )
      
      stats.imagesLinked += result.success
      stats.errors += result.errors
      totalImagesProcessed += orphanedImages.length
      
      console.log(`   ✅ Batch ${imagesBatchNumber} complete: Linked ${result.success} images (${stats.imagesLinked} total, ${result.errors} errors)`)
    }
    
    console.log(`\n   🎉 STEP 2 COMPLETE: Linked ${stats.imagesLinked} images across ${imagesBatchNumber - 1} batches`)
    
    // STEP 3: Link Qualifications to Users via Services (LOOP UNTIL ALL DONE)
    console.log('\n📋 STEP 3: Linking Qualifications to Users via Services...')
    
    // Get all users who own services (fetch once)
    console.log('   🔍 Fetching users with services...')
    const { data: usersWithServices } = await supabase
      .from('services')
      .select('user_id')
      .not('user_id', 'is', null)
    
    const userIds = [...new Set(usersWithServices?.map(s => s.user_id).filter(Boolean) || [])]
    console.log(`   ✅ Found ${userIds.length} users with services`)
    
    let qualificationsBatchNumber = 0
    let totalQualificationsProcessed = 0
    let qualIndex = 0
    
    while (true) {
      qualificationsBatchNumber++
      console.log(`\n   🔍 Batch ${qualificationsBatchNumber}: Fetching orphaned qualifications...`)
      
      const { data: orphanedQualifications, count: orphanedCount } = await supabase
        .from('qualifications')
        .select('id, title, user_id', { count: 'exact' })
        .is('user_id', null)
        .limit(BATCH_SIZE)
      
      if (!orphanedQualifications || orphanedQualifications.length === 0) {
        console.log(`   ✅ No more orphaned qualifications found. Moving to next step.`)
        break
      }
      
      const totalOrphaned = orphanedCount || 0
      console.log(`   ✅ Found ${orphanedQualifications.length} qualifications in this batch (${totalOrphaned} total remaining)`)
      console.log(`   🔄 Processing batch ${qualificationsBatchNumber} with ${CONCURRENCY_LIMIT} parallel workers...`)
      
      const qualProcessor = async (qualification: any) => {
        try {
          // Assign qualifications to users who own services (round-robin)
          if (userIds.length > 0) {
            const currentIndex = qualIndex++
            const userId = userIds[currentIndex % userIds.length]
            
            const { error: updateError } = await supabase
              .from('qualifications')
              .update({ user_id: userId })
              .eq('id', qualification.id)
            
            if (updateError) {
              throw new Error(`Failed to update: ${updateError.message}`)
            }
            return true
          }
          return false
        } catch (error: any) {
          throw new Error(`Qualification ${qualification.id}: ${error.message}`)
        }
      }
      
      const result = await processInParallel(
        orphanedQualifications,
        qualProcessor,
        CONCURRENCY_LIMIT,
        (processed, total, linked) => {
          if (processed % 100 === 0 || processed === total) {
            console.log(`   ⏳ Batch ${qualificationsBatchNumber}: Processed ${processed}/${total} (${linked} linked, ${stats.qualificationsLinked + linked} total)`)
          }
        }
      )
      
      stats.qualificationsLinked += result.success
      stats.errors += result.errors
      totalQualificationsProcessed += orphanedQualifications.length
      
      console.log(`   ✅ Batch ${qualificationsBatchNumber} complete: Linked ${result.success} qualifications (${stats.qualificationsLinked} total, ${result.errors} errors)`)
    }
    
    console.log(`\n   🎉 STEP 3 COMPLETE: Linked ${stats.qualificationsLinked} qualifications across ${qualificationsBatchNumber - 1} batches`)
    
    // STEP 4: Fix Missing user_id in Reviews (via author name matching) (LOOP UNTIL ALL DONE)
    console.log('\n📋 STEP 4: Linking Reviews to Users via Author Name Matching...')
    
    // Build user name map once
    console.log('   🔍 Building user name mapping...')
    const { data: allUsers } = await supabase
      .from('users')
      .select('id, first_name, last_name')
    
    const userMap = new Map<string, string>()
    allUsers?.forEach(user => {
      const fullName = `${user.first_name} ${user.last_name}`.trim().toLowerCase()
      if (fullName) {
        userMap.set(fullName, user.id)
      }
    })
    
    console.log(`   ✅ Built name map for ${userMap.size} users`)
    
    let reviewsBatchNumber = 0
    let totalReviewsProcessed = 0
    
    while (true) {
      reviewsBatchNumber++
      console.log(`\n   🔍 Batch ${reviewsBatchNumber}: Fetching orphaned reviews...`)
      
      const { data: orphanedReviews, count: orphanedCount } = await supabase
        .from('reviews')
        .select('id, author, user_id', { count: 'exact' })
        .is('user_id', null)
        .not('author', 'is', null)
        .limit(BATCH_SIZE)
      
      if (!orphanedReviews || orphanedReviews.length === 0) {
        console.log(`   ✅ No more orphaned reviews found. Moving to final summary.`)
        break
      }
      
      const totalOrphaned = orphanedCount || 0
      console.log(`   ✅ Found ${orphanedReviews.length} reviews in this batch (${totalOrphaned} total remaining)`)
      console.log(`   🔄 Processing batch ${reviewsBatchNumber} with ${CONCURRENCY_LIMIT} parallel workers...`)
      
      const reviewProcessor = async (review: any) => {
        try {
          if (review.author) {
            const authorName = review.author.trim().toLowerCase()
            const userId = userMap.get(authorName)
            
            if (userId) {
              const { error: updateError } = await supabase
                .from('reviews')
                .update({ user_id: userId })
                .eq('id', review.id)
              
              if (updateError) {
                throw new Error(`Failed to update: ${updateError.message}`)
              }
              return true
            }
          }
          return false
        } catch (error: any) {
          throw new Error(`Review ${review.id}: ${error.message}`)
        }
      }
      
      const result = await processInParallel(
        orphanedReviews,
        reviewProcessor,
        CONCURRENCY_LIMIT,
        (processed, total, linked) => {
          if (processed % 100 === 0 || processed === total) {
            console.log(`   ⏳ Batch ${reviewsBatchNumber}: Processed ${processed}/${total} (${linked} linked, ${stats.reviewsLinked + linked} total)`)
          }
        }
      )
      
      stats.reviewsLinked += result.success
      stats.errors += result.errors
      totalReviewsProcessed += orphanedReviews.length
      
      console.log(`   ✅ Batch ${reviewsBatchNumber} complete: Linked ${result.success} reviews (${stats.reviewsLinked} total, ${result.errors} errors)`)
    }
    
    console.log(`\n   🎉 STEP 4 COMPLETE: Linked ${stats.reviewsLinked} reviews across ${reviewsBatchNumber - 1} batches`)
    
    // Final Summary
    console.log('\n' + '='.repeat(70))
    console.log('\n📊 FINAL SUMMARY:')
    console.log(`   ✅ Services linked: ${stats.servicesLinked} (${servicesBatchNumber - 1} batches)`)
    console.log(`   ✅ Images linked: ${stats.imagesLinked} (${imagesBatchNumber - 1} batches)`)
    console.log(`   ✅ Qualifications linked: ${stats.qualificationsLinked} (${qualificationsBatchNumber - 1} batches)`)
    console.log(`   ✅ Reviews linked: ${stats.reviewsLinked} (${reviewsBatchNumber - 1} batches)`)
    console.log(`   ❌ Errors: ${stats.errors}`)
    console.log(`   📈 Total records fixed: ${stats.servicesLinked + stats.imagesLinked + stats.qualificationsLinked + stats.reviewsLinked}`)
    console.log('\n' + '='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Fatal error:', error.message)
    console.error(error)
  }
}

fixOrphanedDataViaReviews()
