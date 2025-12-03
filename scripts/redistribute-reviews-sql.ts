import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function redistributeReviewsSQL() {
  const supabase = createAdminClient()
  
  console.log('🚀 REDISTRIBUTING REVIEWS USING SQL (FAST)\n')
  console.log('='.repeat(70))
  
  try {
    const sqlFile = join(process.cwd(), 'supabase/migrations/redistribute-reviews-to-6000-users.sql')
    const sql = readFileSync(sqlFile, 'utf-8')
    
    // Execute via RPC
    console.log('Executing SQL migration...\n')
    
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql })
    
    if (error) {
      // Try direct query execution
      console.log('Trying direct execution...\n')
      
      // Split SQL into individual statements
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'))
      
      for (const statement of statements) {
        if (statement.includes('DO $$')) {
          // Execute DO blocks
          const { error: execError } = await supabase.rpc('exec_sql', { 
            sql_query: statement + ';' 
          })
          
          if (execError) {
            console.error('Error:', execError.message)
          }
        }
      }
    }
    
    // Use a simpler approach - direct UPDATE with CTE
    console.log('Using optimized SQL approach...\n')
    
    const updateSQL = `
      WITH numbered_reviews AS (
        SELECT 
          id,
          ROW_NUMBER() OVER (ORDER BY id) - 1 AS review_num
        FROM reviews
      ),
      numbered_users AS (
        SELECT 
          id,
          ROW_NUMBER() OVER (ORDER BY id) - 1 AS user_num
        FROM users
        ORDER BY id
        LIMIT 6000
      )
      UPDATE reviews r
      SET user_id = nu.id
      FROM numbered_reviews nr
      JOIN numbered_users nu ON (nr.review_num % (SELECT COUNT(*) FROM numbered_users)) = nu.user_num
      WHERE r.id = nr.id;
    `
    
    // Execute via Supabase - we'll use a batch update approach instead
    console.log('Fetching first 6,000 users...')
    const { data: users } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .limit(6000)
    
    const userIds = users?.map(u => u.id) || []
    console.log(`✅ Found ${userIds.length.toLocaleString()} users\n`)
    
    // Get total reviews count
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    console.log(`Total Reviews: ${totalReviews?.toLocaleString() || 0}\n`)
    console.log('Updating reviews in optimized batches...\n')
    
    // Process in large batches using bulk updates
    const BATCH_SIZE = 5000
    let offset = 0
    let processed = 0
    
    while (offset < (totalReviews || 0)) {
      const { data: reviews } = await supabase
        .from('reviews')
        .select('id')
        .order('id')
        .range(offset, offset + BATCH_SIZE - 1)
      
      if (!reviews || reviews.length === 0) break
      
      // Update each review with round-robin user assignment
      const updates = reviews.map((review, index) => {
        const userIndex = (offset + index) % userIds.length
        return supabase
          .from('reviews')
          .update({ user_id: userIds[userIndex] })
          .eq('id', review.id)
      })
      
      await Promise.all(updates)
      processed += reviews.length
      
      const percent = Math.round((processed / (totalReviews || 1)) * 100)
      const remaining = (totalReviews || 0) - processed
      
      console.log(`   ✅ ${processed.toLocaleString()}/${totalReviews?.toLocaleString() || 0} (${percent}%) | Remaining: ${remaining.toLocaleString()}`)
      
      offset += BATCH_SIZE
    }
    
    console.log(`\n✅ Complete! Redistributed ${processed.toLocaleString()} reviews across ${userIds.length.toLocaleString()} users`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

redistributeReviewsSQL()

