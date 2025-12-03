import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function countReviews() {
  const supabase = createAdminClient()
  
  try {
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    const { count: reviewsWithUserId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    
    const { count: reviewsWithServiceId } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('service_id', 'is', null)
    
    const { count: reviewsWithBoth } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
      .not('service_id', 'is', null)
    
    console.log('📊 REVIEWS TABLE COUNT\n')
    console.log('='.repeat(70))
    console.log(`Total Reviews: ${totalReviews || 0}`)
    console.log(`Reviews with user_id: ${reviewsWithUserId || 0}`)
    console.log(`Reviews with service_id: ${reviewsWithServiceId || 0}`)
    console.log(`Reviews with BOTH user_id AND service_id: ${reviewsWithBoth || 0}`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
  }
}

countReviews()

