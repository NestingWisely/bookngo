import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function testCount() {
  const supabase = createAdminClient()
  
  console.log('Testing review count methods...\n')
  
  // Method 1: Count query
  console.log('Method 1: Count query with select("*")')
  const { count: count1, error: error1 } = await supabase
    .from('reviews')
    .select('*', { count: 'exact', head: true })
  console.log(`   Result: ${count1 || 0}, Error: ${error1?.message || 'None'}\n`)
  
  // Method 2: Count query with select("id")
  console.log('Method 2: Count query with select("id")')
  const { count: count2, error: error2 } = await supabase
    .from('reviews')
    .select('id', { count: 'exact', head: true })
  console.log(`   Result: ${count2 || 0}, Error: ${error2?.message || 'None'}\n`)
  
  // Method 3: Fetch first batch
  console.log('Method 3: Fetch first 10 reviews')
  const { data: reviews, error: error3 } = await supabase
    .from('reviews')
    .select('id')
    .limit(10)
  console.log(`   Found: ${reviews?.length || 0} reviews, Error: ${error3?.message || 'None'}`)
  if (reviews && reviews.length > 0) {
    console.log(`   First review ID: ${reviews[0].id}`)
  }
  console.log()
  
  // Method 4: Batch counting
  console.log('Method 4: Batch counting (first 10K)')
  let batchCount = 0
  const { data: batch, error: error4 } = await supabase
    .from('reviews')
    .select('id')
    .order('id')
    .range(0, 9999)
  console.log(`   Found: ${batch?.length || 0} reviews, Error: ${error4?.message || 'None'}\n`)
  
  // Method 5: Check if table exists
  console.log('Method 5: Check table structure')
  const { data: sample, error: error5 } = await supabase
    .from('reviews')
    .select('id, user_id, service_id')
    .limit(1)
  console.log(`   Sample: ${sample ? JSON.stringify(sample[0]) : 'None'}, Error: ${error5?.message || 'None'}\n`)
}

testCount().catch(console.error)

