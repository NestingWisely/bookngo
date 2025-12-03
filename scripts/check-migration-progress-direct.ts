import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkProgress() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })

  try {
    await client.connect()
    
    console.log('📊 MIGRATION PROGRESS STATUS\n')
    console.log('='.repeat(70))
    
    // Get actual counts using SQL
    const result = await client.query(`
      SELECT 
        COUNT(*) as total_reviews,
        COUNT(user_id) as reviews_with_user_id,
        COUNT(*) - COUNT(user_id) as reviews_without_user_id,
        COUNT(DISTINCT user_id) as unique_users_with_reviews
      FROM reviews
    `)
    
    const stats = result.rows[0]
    const total = parseInt(stats.total_reviews)
    const withUserId = parseInt(stats.reviews_with_user_id)
    const withoutUserId = parseInt(stats.reviews_without_user_id)
    const uniqueUsers = parseInt(stats.unique_users_with_reviews)
    const percentage = total > 0 ? ((withUserId / total) * 100).toFixed(1) : '0'
    
    console.log(`Total Reviews: ${total.toLocaleString()}`)
    console.log(`Reviews WITH user_id: ${withUserId.toLocaleString()}`)
    console.log(`Reviews WITHOUT user_id: ${withoutUserId.toLocaleString()}`)
    console.log(`Progress: ${percentage}%`)
    console.log(`Unique users with reviews: ${uniqueUsers}`)
    console.log('='.repeat(70))
    
    if (withUserId === 0) {
      console.log('\n⚠️  Migration has NOT started or failed')
    } else if (withoutUserId === 0) {
      console.log('\n✅ Migration COMPLETE - All reviews have user_id!')
    } else {
      console.log(`\n⏳ Migration IN PROGRESS: ${withUserId.toLocaleString()}/${total.toLocaleString()} reviews processed`)
      const remaining = total - withUserId
      const estimatedBatches = Math.ceil(remaining / 50000)
      console.log(`   Remaining: ${remaining.toLocaleString()} reviews (~${estimatedBatches} batches)`)
    }
    
    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkProgress()

