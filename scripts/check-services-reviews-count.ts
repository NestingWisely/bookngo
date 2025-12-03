import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkServicesReviewsCount() {
  const supabase = createAdminClient()
  
  try {
    // Total services
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    // Get all distinct service_ids from reviews
    const { data: allReviews } = await supabase
      .from('reviews')
      .select('service_id')
      .not('service_id', 'is', null)
    
    const servicesWithReviews = new Set(allReviews?.map(r => r.service_id).filter(Boolean) || [])
    const servicesWithReviewsCount = servicesWithReviews.size
    
    // Orphaned services
    const { count: orphanedServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .is('user_id', null)
    
    // Get orphaned service IDs
    const { data: orphanedServicesData } = await supabase
      .from('services')
      .select('id')
      .is('user_id', null)
    
    const orphanedIds = orphanedServicesData?.map(s => s.id) || []
    
    // Check which orphaned services have reviews
    const orphanedWithReviews = orphanedIds.filter(id => servicesWithReviews.has(id))
    const orphanedWithoutReviews = orphanedIds.filter(id => !servicesWithReviews.has(id))
    
    console.log('📊 SERVICES WITH REVIEWS ANALYSIS\n')
    console.log('='.repeat(70))
    console.log(`Total Services: ${totalServices || 0}`)
    console.log(`Services WITH reviews: ${servicesWithReviewsCount}`)
    console.log(`Services WITHOUT reviews: ${(totalServices || 0) - servicesWithReviewsCount}`)
    console.log(`\nOrphaned Services: ${orphanedServices || 0}`)
    console.log(`Orphaned Services WITH reviews: ${orphanedWithReviews.length}`)
    console.log(`Orphaned Services WITHOUT reviews: ${orphanedWithoutReviews.length}`)
    console.log('='.repeat(70))
    
    if ((totalServices || 0) === servicesWithReviewsCount) {
      console.log('\n✅ YES - Every service has at least one review')
    } else {
      console.log(`\n❌ NO - ${(totalServices || 0) - servicesWithReviewsCount} services have NO reviews`)
    }
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
  }
}

checkServicesReviewsCount()

