import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkReviewsPerUser() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  const projectRef = SUPABASE_URL!.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD!)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })

  await client.connect()
  
  const result = await client.query(`
    SELECT 
      COUNT(DISTINCT user_id) as users_with_reviews,
      COUNT(*) as total_reviews,
      ROUND(AVG(review_count), 2) as avg_reviews_per_user,
      MIN(review_count) as min_reviews_per_user,
      MAX(review_count) as max_reviews_per_user
    FROM (
      SELECT 
        user_id,
        COUNT(*) as review_count
      FROM reviews
      WHERE user_id IS NOT NULL
      GROUP BY user_id
    ) user_review_counts
  `)

  const totalUsersResult = await client.query(`SELECT COUNT(*) as total FROM users`)
  const totalUsers = parseInt(totalUsersResult.rows[0].total)

  console.log('='.repeat(70))
  console.log('📊 REVIEWS PER USER STATISTICS\n')
  console.log(`  Total users: ${totalUsers}`)
  console.log(`  Users with reviews: ${result.rows[0].users_with_reviews}`)
  console.log(`  Total reviews: ${result.rows[0].total_reviews}`)
  console.log(`  Average reviews per user: ${result.rows[0].avg_reviews_per_user}`)
  console.log(`  Min reviews per user: ${result.rows[0].min_reviews_per_user}`)
  console.log(`  Max reviews per user: ${result.rows[0].max_reviews_per_user}`)
  console.log('='.repeat(70))
  
  await client.end()
}

checkReviewsPerUser().catch(console.error)

