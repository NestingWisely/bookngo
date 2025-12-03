import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function verifyStatus() {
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
      COUNT(*) as total,
      COUNT(CASE WHEN review_count >= 4 AND review_count <= 7 THEN 1 END) as with_4to7,
      COUNT(CASE WHEN review_count < 4 THEN 1 END) as less_than_4,
      COUNT(CASE WHEN review_count > 7 THEN 1 END) as more_than_7,
      MIN(review_count) as min,
      MAX(review_count) as max,
      ROUND(AVG(review_count), 1) as avg
    FROM (
      SELECT s.id, COALESCE(COUNT(r.id), 0) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id
    ) counts
  `)

  console.log('Review Distribution:')
  console.log(result.rows[0])
  
  await client.end()
}

verifyStatus().catch(console.error)

