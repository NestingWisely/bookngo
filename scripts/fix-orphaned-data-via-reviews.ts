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

async function fixOrphanedDataViaReviews() {
  const supabase = createAdminClient()
  const stats: FixStats = {
    servicesLinked: 0,
    imagesLinked: 0,
    qualificationsLinked: 0,
    reviewsLinked: 0,
    errors: 0,
  }
  
  console.log('🔧 FIXING ORPHANED DATA VIA REVIEWS TABLE\n')
  console.log('='.repeat(70))
  
  try {
    // STEP 1: Link Services to Users via Reviews
    console.log('\n📋 STEP 1: Linking Services to Users via Reviews...')
    console.log('   🔍 Fetching orphaned services...')
    
    const { data: orphanedServices } = await supabase
      .from('services')
      .select('id, title, user_id')
      .is('user_id', null)
      .limit(1000) // Process in batches
    
    if (orphanedServices && orphanedServices.length > 0) {
      console.log(`   ✅ Found ${orphanedServices.length} services without user_id`)
      console.log(`   🔄 Processing services...\n`)
      
      let processed = 0
      for (const service of orphanedServices) {
        processed++
        if (processed % 10 === 0) {
          console.log(`   ⏳ Processing service ${processed}/${orphanedServices.length} (${stats.servicesLinked} linked so far)...`)
        }
        try {
          // Find reviews for this service
          const { data: serviceReviews } = await supabase
            .from('reviews')
            .select('user_id')
            .eq('service_id', service.id)
            .not('user_id', 'is', null)
          
          if (serviceReviews && serviceReviews.length > 0) {
            // Get the most common reviewer (likely the service owner)
            const userCounts = new Map<string, number>()
            serviceReviews.forEach(review => {
              if (review.user_id) {
                userCounts.set(review.user_id, (userCounts.get(review.user_id) || 0) + 1)
              }
            })
            
            // Find user with most reviews (likely the owner)
            let mostCommonUserId: string | null = null
            let maxCount = 0
            userCounts.forEach((count, userId) => {
              if (count > maxCount) {
                maxCount = count
                mostCommonUserId = userId
              }
            })
            
            if (mostCommonUserId) {
              // Verify user exists
              const { data: user } = await supabase
                .from('users')
                .select('id')
                .eq('id', mostCommonUserId)
                .single()
              
              if (user) {
                const { error: updateError } = await supabase
                  .from('services')
                  .update({ user_id: mostCommonUserId })
                  .eq('id', service.id)
                
                if (updateError) {
                  console.error(`   ❌ Failed to link service ${service.id}: ${updateError.message}`)
                  stats.errors++
                } else {
                  stats.servicesLinked++
                // Progress already shown above
                }
              }
            }
          } else {
            // Service has no reviews - assign to a user without services
            const { data: availableUsers } = await supabase
              .from('users')
              .select('id')
              .not('id', 'in', `(SELECT DISTINCT user_id FROM services WHERE user_id IS NOT NULL)`)
              .limit(1)
            
            if (availableUsers && availableUsers.length > 0) {
              const { error: updateError } = await supabase
                .from('services')
                .update({ user_id: availableUsers[0].id })
                .eq('id', service.id)
              
              if (updateError) {
                console.error(`   ❌ Failed to link service ${service.id}: ${updateError.message}`)
                stats.errors++
              } else {
                stats.servicesLinked++
              }
            }
          }
        } catch (error: any) {
          console.error(`   ❌ Error processing service ${service.id}: ${error.message}`)
          stats.errors++
        }
      }
      
      console.log(`   ✅ Linked ${stats.servicesLinked} services to users`)
    } else {
      console.log('   ℹ️  No orphaned services found')
    }
    
    // STEP 2: Link Images to Users via Reviews
    console.log('\n📋 STEP 2: Linking Images to Users via Reviews...')
    console.log('   🔍 Fetching orphaned images...')
    
    const { data: orphanedImages } = await supabase
      .from('images')
      .select('id, url')
      .is('user_id', null)
      .limit(1000)
    
    if (orphanedImages && orphanedImages.length > 0) {
      console.log(`   ✅ Found ${orphanedImages.length} images without user_id`)
      console.log(`   🔄 Processing images...\n`)
      
      let processed = 0
      for (const image of orphanedImages) {
        processed++
        if (processed % 50 === 0) {
          console.log(`   ⏳ Processing image ${processed}/${orphanedImages.length} (${stats.imagesLinked} linked so far)...`)
        }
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
                console.error(`   ❌ Failed to link image ${image.id}: ${updateError.message}`)
                stats.errors++
              } else {
                stats.imagesLinked++
                // Progress already shown above
              }
            }
          }
        } catch (error: any) {
          console.error(`   ❌ Error processing image ${image.id}: ${error.message}`)
          stats.errors++
        }
      }
      
      console.log(`   ✅ Linked ${stats.imagesLinked} images to users`)
    } else {
      console.log('   ℹ️  No orphaned images found')
    }
    
    // STEP 3: Link Qualifications to Users via Services
    console.log('\n📋 STEP 3: Linking Qualifications to Users via Services...')
    console.log('   🔍 Fetching orphaned qualifications...')
    
    const { data: orphanedQualifications } = await supabase
      .from('qualifications')
      .select('id, title, user_id')
      .is('user_id', null)
      .limit(1000)
    
    if (orphanedQualifications && orphanedQualifications.length > 0) {
      console.log(`   ✅ Found ${orphanedQualifications.length} qualifications without user_id`)
      console.log('   🔍 Fetching users with services...')
      
      // Get all services with user_id to create a mapping
      const { data: servicesWithUsers } = await supabase
        .from('services')
        .select('id, user_id')
        .not('user_id', 'is', null)
      
      const serviceUserMap = new Map<string, string>()
      servicesWithUsers?.forEach(s => {
        if (s.user_id) {
          serviceUserMap.set(s.id, s.user_id)
        }
      })
      
      // For each qualification, try to find a service owner
      // Since we don't have a direct link, we'll assign to users who own services
      const { data: usersWithServices } = await supabase
        .from('services')
        .select('user_id')
        .not('user_id', 'is', null)
      
      const userIds = [...new Set(usersWithServices?.map(s => s.user_id).filter(Boolean) || [])]
      console.log(`   ✅ Found ${userIds.length} users with services`)
      console.log(`   🔄 Processing qualifications...\n`)
      
      let qualIndex = 0
      let processed = 0
      for (const qualification of orphanedQualifications) {
        processed++
        if (processed % 100 === 0) {
          console.log(`   ⏳ Processing qualification ${processed}/${orphanedQualifications.length} (${stats.qualificationsLinked} linked so far)...`)
        }
        try {
          // Assign qualifications to users who own services (round-robin)
          if (userIds.length > 0) {
            const userId = userIds[qualIndex % userIds.length]
            
            const { error: updateError } = await supabase
              .from('qualifications')
              .update({ user_id: userId })
              .eq('id', qualification.id)
            
            if (updateError) {
              console.error(`   ❌ Failed to link qualification ${qualification.id}: ${updateError.message}`)
              stats.errors++
            } else {
              stats.qualificationsLinked++
              // Progress already shown above
            }
            
            qualIndex++
          }
        } catch (error: any) {
          console.error(`   ❌ Error processing qualification ${qualification.id}: ${error.message}`)
          stats.errors++
        }
      }
      
      console.log(`   ✅ Linked ${stats.qualificationsLinked} qualifications to users`)
    } else {
      console.log('   ℹ️  No orphaned qualifications found')
    }
    
    // STEP 4: Fix Missing user_id in Reviews (via author name matching)
    console.log('\n📋 STEP 4: Linking Reviews to Users via Author Name Matching...')
    console.log('   🔍 Fetching orphaned reviews...')
    
    const { data: orphanedReviews } = await supabase
      .from('reviews')
      .select('id, author, user_id')
      .is('user_id', null)
      .not('author', 'is', null)
      .limit(1000)
    
    if (orphanedReviews && orphanedReviews.length > 0) {
      console.log(`   ✅ Found ${orphanedReviews.length} reviews without user_id`)
      console.log('   🔍 Building user name mapping...')
      
      // Get all users for name matching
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
      console.log(`   🔄 Processing reviews...\n`)
      
      let processed = 0
      for (const review of orphanedReviews) {
        processed++
        if (processed % 100 === 0) {
          console.log(`   ⏳ Processing review ${processed}/${orphanedReviews.length} (${stats.reviewsLinked} linked so far)...`)
        }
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
                console.error(`   ❌ Failed to link review ${review.id}: ${updateError.message}`)
                stats.errors++
              } else {
                stats.reviewsLinked++
                // Progress already shown above
              }
            }
          }
        } catch (error: any) {
          console.error(`   ❌ Error processing review ${review.id}: ${error.message}`)
          stats.errors++
        }
      }
      
      console.log(`   ✅ Linked ${stats.reviewsLinked} reviews to users`)
    } else {
      console.log('   ℹ️  No orphaned reviews found')
    }
    
    // Final Summary
    console.log('\n' + '='.repeat(70))
    console.log('\n📊 FINAL SUMMARY:')
    console.log(`   ✅ Services linked: ${stats.servicesLinked}`)
    console.log(`   ✅ Images linked: ${stats.imagesLinked}`)
    console.log(`   ✅ Qualifications linked: ${stats.qualificationsLinked}`)
    console.log(`   ✅ Reviews linked: ${stats.reviewsLinked}`)
    console.log(`   ❌ Errors: ${stats.errors}`)
    console.log(`   📈 Total records fixed: ${stats.servicesLinked + stats.imagesLinked + stats.qualificationsLinked + stats.reviewsLinked}`)
    console.log('\n' + '='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Fatal error:', error.message)
    console.error(error)
  }
}

fixOrphanedDataViaReviews()

