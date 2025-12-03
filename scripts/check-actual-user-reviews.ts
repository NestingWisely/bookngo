import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkActualState() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  const projectRef = SUPABASE_URL!.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD!)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })

  await client.connect()
  
  const reviewStats = await client.query(`
    SELECT 
      COUNT(DISTINCT user_id) as users_with_reviews,
      COUNT(*) as total_reviews
    FROM reviews
    WHERE user_id IS NOT NULL
  `)

  const totalUsers = await client.query(`SELECT COUNT(*) as total FROM users`)
  
  console.log('='.repeat(70))
  console.log('📊 ACTUAL STATE:\n')
  console.log(`  Total users: ${totalUsers.rows[0].total}`)
  console.log(`  Users with reviews: ${reviewStats.rows[0].users_with_reviews}`)
  console.log(`  Users without reviews: ${parseInt(totalUsers.rows[0].total) - parseInt(reviewStats.rows[0].users_with_reviews)}`)
  console.log(`  Total reviews: ${reviewStats.rows[0].total_reviews}`)
  console.log('='.repeat(70))
  
  await client.end()
}

checkActualState().catch(console.error)

