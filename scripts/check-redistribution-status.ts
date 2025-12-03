import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkRedistributionStatus() {
  const supabase = createAdminClient()
  
  console.log('📊 REDISTRIBUTION PROCESS STATUS\n')
  console.log('='.repeat(70))
  
  try {
    // ========================================================================
    // STEP 1 STATUS: Reviews Redistributed Across Services
    // ========================================================================
    console.log('\n📋 STEP 1: Reviews Redistributed Across Services')
    
    const { count: totalReviews, error: totalReviewsError } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    if (totalReviewsError) {
      console.log(`   ⚠️  Error getting total reviews: ${totalReviewsError.message}`)
    }
    
    const { count: reviewsWithServiceId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('service_id', 'is', null)
    
    const { count: reviewsWithoutServiceId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .is('service_id', null)
    
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    // Check distribution across services
    const { data: serviceReviewCounts } = await supabase
      .from('reviews')
      .select('service_id')
      .not('service_id', 'is', null)
    
    const serviceReviewMap = new Map<string, number>()
    serviceReviewCounts?.forEach(r => {
      if (r.service_id) {
        serviceReviewMap.set(r.service_id, (serviceReviewMap.get(r.service_id) || 0) + 1)
      }
    })
    
    const servicesWithReviews = serviceReviewMap.size
    const avgReviewsPerService = servicesWithReviews > 0 
      ? Math.round((reviewsWithServiceId || 0) / servicesWithReviews) 
      : 0
    
    console.log(`   Total Reviews: ${totalReviews || 0}`)
    console.log(`   Reviews with service_id: ${reviewsWithServiceId || 0}`)
    console.log(`   Total Services: ${totalServices || 0}`)
    console.log(`   Services with reviews: ${servicesWithReviews}`)
    console.log(`   Average reviews per service: ${avgReviewsPerService}`)
    console.log(`   Status: ${(reviewsWithServiceId || 0) === (totalReviews || 0) ? '✅ COMPLETE' : `⏳ IN PROGRESS (${reviewsWithServiceId || 0}/${totalReviews || 0})`}`)
    
    // ========================================================================
    // STEP 2 STATUS: Reviews Redistributed Across Users
    // ========================================================================
    console.log('\n📋 STEP 2: Reviews Redistributed Across Users')
    
    const { count: reviewsWithUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const { count: totalUsers } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    // Check distribution across users
    const { data: userReviewCounts } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
    
    const userReviewMap = new Map<string, number>()
    userReviewCounts?.forEach(r => {
      if (r.user_id) {
        userReviewMap.set(r.user_id, (userReviewMap.get(r.user_id) || 0) + 1)
      }
    })
    
    const usersWithReviews = userReviewMap.size
    const avgReviewsPerUser = usersWithReviews > 0 
      ? Math.round((reviewsWithUserId || 0) / usersWithReviews) 
      : 0
    
    console.log(`   Reviews with user_id: ${reviewsWithUserId || 0}`)
    console.log(`   Total Users: ${totalUsers || 0}`)
    console.log(`   Users with reviews: ${usersWithReviews}`)
    console.log(`   Average reviews per user: ${avgReviewsPerUser}`)
    console.log(`   Status: ${(reviewsWithUserId || 0) === (totalReviews || 0) ? '✅ COMPLETE' : `⏳ IN PROGRESS (${reviewsWithUserId || 0}/${totalReviews || 0})`}`)
    
    // ========================================================================
    // STEP 3 STATUS: Services Distributed Across Users
    // ========================================================================
    console.log('\n📋 STEP 3: Services Distributed Across Users')
    
    const { count: servicesWithUserId } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedServices = (totalServices || 0) - (servicesWithUserId || 0)
    
    // Check distribution across first 6000 users
    const { data: first6000Users } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .limit(6000)
    
    const { data: servicesByUser } = await supabase
      .from('services')
      .select('user_id')
      .not('user_id', 'is', null)
      .in('user_id', first6000Users?.map(u => u.id) || [])
    
    const userServiceMap = new Map<string, number>()
    servicesByUser?.forEach(s => {
      if (s.user_id) {
        userServiceMap.set(s.user_id, (userServiceMap.get(s.user_id) || 0) + 1)
      }
    })
    
    const usersWithServices = userServiceMap.size
    const avgServicesPerUser = usersWithServices > 0 
      ? Math.round((servicesWithUserId || 0) / usersWithServices) 
      : 0
    
    console.log(`   Services with user_id: ${servicesWithUserId || 0}`)
    console.log(`   Orphaned services: ${orphanedServices}`)
    console.log(`   Users with services (first 6000): ${usersWithServices}`)
    console.log(`   Average services per user: ${avgServicesPerUser}`)
    console.log(`   Status: ${orphanedServices === 0 ? '✅ COMPLETE' : `⏳ IN PROGRESS (${orphanedServices} orphaned)`}`)
    
    // ========================================================================
    // STEP 4 STATUS: Images Fixed
    // ========================================================================
    console.log('\n📋 STEP 4: Images Fixed')
    
    const { count: totalImages } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
    
    const { count: imagesWithUserId } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedImages = (totalImages || 0) - (imagesWithUserId || 0)
    
    console.log(`   Total Images: ${totalImages || 0}`)
    console.log(`   Images with user_id: ${imagesWithUserId || 0}`)
    console.log(`   Orphaned images: ${orphanedImages}`)
    console.log(`   Status: ${orphanedImages === 0 ? '✅ COMPLETE' : `⏳ IN PROGRESS (${orphanedImages} orphaned)`}`)
    
    // ========================================================================
    // STEP 5 STATUS: Qualifications Fixed
    // ========================================================================
    console.log('\n📋 STEP 5: Qualifications Fixed')
    
    const { count: totalQualifications } = await supabase
      .from('qualifications')
      .select('*', { count: 'exact', head: true })
    
    const { count: qualificationsWithUserId } = await supabase
      .from('qualifications')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedQualifications = (totalQualifications || 0) - (qualificationsWithUserId || 0)
    
    console.log(`   Total Qualifications: ${totalQualifications || 0}`)
    console.log(`   Qualifications with user_id: ${qualificationsWithUserId || 0}`)
    console.log(`   Orphaned qualifications: ${orphanedQualifications}`)
    console.log(`   Status: ${orphanedQualifications === 0 ? '✅ COMPLETE' : `⏳ IN PROGRESS (${orphanedQualifications} orphaned)`}`)
    
    // ========================================================================
    // STEP 6 STATUS: Orphaned Reviews Fixed
    // ========================================================================
    console.log('\n📋 STEP 6: Orphaned Reviews Fixed')
    
    const { count: reviewsWithoutUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .is('user_id', null)
    
    const orphanedReviews = reviewsWithoutUserId || 0
    
    console.log(`   Orphaned reviews (no user_id): ${orphanedReviews}`)
    console.log(`   Status: ${orphanedReviews === 0 ? '✅ COMPLETE' : `⏳ IN PROGRESS (${orphanedReviews} orphaned)`}`)
    
    // ========================================================================
    // OVERALL SUMMARY
    // ========================================================================
    console.log('\n' + '='.repeat(70))
    console.log('📊 OVERALL PROGRESS SUMMARY')
    console.log('='.repeat(70))
    
    // Use actual counts for completion check
    const actualTotalReviews = reviewsWithServiceId || 0
    const step1Complete = (reviewsWithoutServiceId || 0) === 0
    const step2Complete = (reviewsWithoutUserId || 0) === 0
    const step3Complete = orphanedServices === 0
    const step4Complete = orphanedImages === 0
    const step5Complete = orphanedQualifications === 0
    const step6Complete = orphanedReviews === 0
    
    const completedSteps = [step1Complete, step2Complete, step3Complete, step4Complete, step5Complete, step6Complete].filter(Boolean).length
    const totalSteps = 6
    const progressPercent = Math.round((completedSteps / totalSteps) * 100)
    
    console.log(`\n   Steps Completed: ${completedSteps}/${totalSteps} (${progressPercent}%)`)
    console.log(`   ✅ Step 1 (Reviews→Services): ${step1Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    console.log(`   ✅ Step 2 (Reviews→Users): ${step2Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    console.log(`   ✅ Step 3 (Services→Users): ${step3Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    console.log(`   ✅ Step 4 (Images→Users): ${step4Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    console.log(`   ✅ Step 5 (Qualifications→Users): ${step5Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    console.log(`   ✅ Step 6 (Orphaned Reviews): ${step6Complete ? 'COMPLETE' : 'IN PROGRESS'}`)
    
    console.log('\n' + '='.repeat(70))
    
    if (progressPercent === 100) {
      console.log('\n🎉 ALL STEPS COMPLETE!')
    } else {
      console.log(`\n⏳ Process is ${progressPercent}% complete. Continue running the script to finish.`)
    }
    
  } catch (error: any) {
    console.error('\n❌ Error checking status:', error.message)
    console.error(error)
  }
}

checkRedistributionStatus()

