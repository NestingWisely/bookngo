import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkReviewsDirect() {
  const supabase = createAdminClient()
  
  console.log('🔍 CHECKING REVIEWS TABLE DIRECTLY\n')
  console.log('='.repeat(70))
  
  try {
    // Try different count methods
    console.log('Method 1: Count with head:true')
    const { count: count1, error: error1 } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    console.log(`   Count: ${count1 || 0}, Error: ${error1?.message || 'None'}`)
    
    console.log('\nMethod 2: Select with limit')
    const { data: sample, error: error2 } = await supabase
      .from('reviews')
      .select('id, user_id, service_id')
      .limit(10)
    console.log(`   Sample records: ${sample?.length || 0}, Error: ${error2?.message || 'None'}`)
    if (sample && sample.length > 0) {
      console.log(`   First record: ${JSON.stringify(sample[0])}`)
    }
    
    console.log('\nMethod 3: Count reviews with user_id')
    const { count: countWithUserId, error: error3 } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('user_id', 'is', null)
    console.log(`   Reviews with user_id: ${countWithUserId || 0}, Error: ${error3?.message || 'None'}`)
    
    console.log('\nMethod 4: Count reviews with service_id')
    const { count: countWithServiceId, error: error4 } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .not('service_id', 'is', null)
    console.log(`   Reviews with service_id: ${countWithServiceId || 0}, Error: ${error4?.message || 'None'}`)
    
    console.log('\nMethod 5: Get unique user_ids from reviews')
    const { data: uniqueUsers, error: error5 } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
      .limit(10000)
    
    if (uniqueUsers) {
      const uniqueSet = new Set(uniqueUsers.map(r => r.user_id).filter(Boolean))
      console.log(`   Unique user_ids in sample: ${uniqueSet.size}`)
      console.log(`   Sample size: ${uniqueUsers.length}`)
    } else {
      console.log(`   Error: ${error5?.message || 'Unknown'}`)
    }
    
    console.log('\n' + '='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

checkReviewsDirect()

