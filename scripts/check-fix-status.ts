import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkFixStatus() {
  const supabase = createAdminClient()
  
  console.log('📊 CHECKING FIX STATUS\n')
  console.log('='.repeat(70))
  
  try {
    // Check services
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    const { count: servicesWithUserId } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedServices = (totalServices || 0) - (servicesWithUserId || 0)
    
    // Check images
    const { count: totalImages } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
    
    const { count: imagesWithUserId } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedImages = (totalImages || 0) - (imagesWithUserId || 0)
    
    // Check qualifications
    const { count: totalQualifications } = await supabase
      .from('qualifications')
      .select('*', { count: 'exact', head: true })
    
    const { count: qualificationsWithUserId } = await supabase
      .from('qualifications')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedQualifications = (totalQualifications || 0) - (qualificationsWithUserId || 0)
    
    // Check reviews
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    const { count: reviewsWithUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const orphanedReviews = (totalReviews || 0) - (reviewsWithUserId || 0)
    
    console.log('\n📈 CURRENT STATUS:')
    console.log(`\n   SERVICES:`)
    console.log(`      Total: ${totalServices || 0}`)
    console.log(`      With user_id: ${servicesWithUserId || 0} (${((servicesWithUserId || 0) / (totalServices || 1) * 100).toFixed(2)}%)`)
    console.log(`      Orphaned: ${orphanedServices} (${(orphanedServices / (totalServices || 1) * 100).toFixed(2)}%)`)
    
    console.log(`\n   IMAGES:`)
    console.log(`      Total: ${totalImages || 0}`)
    console.log(`      With user_id: ${imagesWithUserId || 0} (${((imagesWithUserId || 0) / (totalImages || 1) * 100).toFixed(2)}%)`)
    console.log(`      Orphaned: ${orphanedImages} (${(orphanedImages / (totalImages || 1) * 100).toFixed(2)}%)`)
    
    console.log(`\n   QUALIFICATIONS:`)
    console.log(`      Total: ${totalQualifications || 0}`)
    console.log(`      With user_id: ${qualificationsWithUserId || 0} (${((qualificationsWithUserId || 0) / (totalQualifications || 1) * 100).toFixed(2)}%)`)
    console.log(`      Orphaned: ${orphanedQualifications} (${(orphanedQualifications / (totalQualifications || 1) * 100).toFixed(2)}%)`)
    
    console.log(`\n   REVIEWS:`)
    console.log(`      Total: ${totalReviews || 0}`)
    console.log(`      With user_id: ${reviewsWithUserId || 0} (${((reviewsWithUserId || 0) / (totalReviews || 1) * 100).toFixed(2)}%)`)
    console.log(`      Orphaned: ${orphanedReviews} (${(orphanedReviews / (totalReviews || 1) * 100).toFixed(2)}%)`)
    
    const totalOrphaned = orphanedServices + orphanedImages + orphanedQualifications + orphanedReviews
    
    console.log('\n' + '='.repeat(70))
    console.log(`\n⚠️  TOTAL ORPHANED RECORDS: ${totalOrphaned}`)
    
    if (totalOrphaned > 0) {
      console.log(`\n❌ FIX INCOMPLETE - ${totalOrphaned} records still need to be fixed`)
      console.log(`\n   Run the fix script again to process remaining batches`)
    } else {
      console.log(`\n✅ ALL RECORDS FIXED - Database is clean!`)
    }
    
    console.log('\n' + '='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error)
  }
}

checkFixStatus()

