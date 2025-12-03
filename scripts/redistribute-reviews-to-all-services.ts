import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function redistributeReviews() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('='.repeat(70))
    console.log('🔄 REDISTRIBUTING REVIEWS TO ENSURE ALL SERVICES HAVE 4-7 REVIEWS\n')

    await client.query('BEGIN')

    try {
      // Step 1: Delete reviews from services with more than 7 reviews
      console.log('Step 1: Removing excess reviews from services with >7 reviews...\n')
      
      const deleteResult = await client.query(`
        DELETE FROM reviews
        WHERE id IN (
          SELECT id
          FROM (
            SELECT 
              r.id,
              ROW_NUMBER() OVER (PARTITION BY r.service_id ORDER BY r.created_at DESC) as rn
            FROM reviews r
            INNER JOIN (
              SELECT service_id, COUNT(*) as review_count
              FROM reviews
              GROUP BY service_id
              HAVING COUNT(*) > 7
            ) excess ON r.service_id = excess.service_id
          ) ranked
          WHERE rn > 7
        )
      `)
      
      console.log(`✅ Deleted ${deleteResult.rowCount} excess reviews from services\n`)

      // Step 2: Get services that need reviews (< 4)
      const servicesNeeding = await client.query(`
        SELECT 
          s.id as service_id,
          COALESCE(COUNT(r.id), 0) as review_count
        FROM services s
        LEFT JOIN reviews r ON r.service_id = s.id
        GROUP BY s.id
        HAVING COALESCE(COUNT(r.id), 0) < 4
        ORDER BY s.id
      `)

      console.log(`Services needing reviews (<4): ${servicesNeeding.rows.length}\n`)

      // Step 3: Get services with exactly 7 reviews (we can't take from them)
      // Get services with 4-6 reviews that we can take from if needed
      const servicesWith4to6 = await client.query(`
        SELECT 
          s.id as service_id,
          COUNT(r.id) as review_count
        FROM services s
        INNER JOIN reviews r ON r.service_id = s.id
        GROUP BY s.id
        HAVING COUNT(r.id) >= 4 AND COUNT(r.id) <= 6
        ORDER BY COUNT(r.id) DESC
      `)

      // Step 4: For each service needing reviews, reassign reviews from services with 4-6
      // But we need to be careful - we can't exceed 16 reviews per user
      // So we'll reassign reviews by changing their service_id

      let reassigned = 0
      for (const serviceNeeding of servicesNeeding.rows) {
        const currentCount = parseInt(serviceNeeding.review_count)
        const needed = 4 - currentCount

        if (needed <= 0) continue

        // Find reviews from services with 4-6 reviews to reassign
        for (let i = 0; i < needed && servicesWith4to6.rows.length > 0; i++) {
          const sourceService = servicesWith4to6.rows[0]
          const sourceCount = parseInt(sourceService.review_count)

          // Get one review from this service
          const reviewToMove = await client.query(`
            SELECT id
            FROM reviews
            WHERE service_id = $1
            LIMIT 1
          `, [sourceService.service_id])

          if (reviewToMove.rows.length > 0) {
            await client.query(`
              UPDATE reviews
              SET service_id = $1
              WHERE id = $2
            `, [serviceNeeding.service_id, reviewToMove.rows[0].id])

            reassigned++

            // Update source service count
            sourceService.review_count = (sourceCount - 1).toString()

            // Remove from list if it goes below 4
            if (sourceCount - 1 < 4) {
              servicesWith4to6.rows.shift()
            }
          } else {
            servicesWith4to6.rows.shift()
          }
        }
      }

      console.log(`✅ Reassigned ${reassigned} reviews to services needing them\n`)

      await client.query('COMMIT')

    } catch (error: any) {
      await client.query('ROLLBACK')
      console.error('\n❌ Error, rolled back:', error.message)
      throw error
    }

    // Final verification
    const finalStats = await client.query(`
      SELECT 
        COUNT(*) as total_services,
        COUNT(CASE WHEN review_count >= 4 AND review_count <= 7 THEN 1 END) as with_4to7,
        COUNT(CASE WHEN review_count < 4 THEN 1 END) as with_less,
        COUNT(CASE WHEN review_count > 7 THEN 1 END) as with_more,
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

    console.log('='.repeat(70))
    console.log('📊 FINAL STATISTICS\n')
    console.log(`  Total services: ${finalStats.rows[0].total_services}`)
    console.log(`  Services with 4-7 reviews: ${finalStats.rows[0].with_4to7}`)
    console.log(`  Services with <4 reviews: ${finalStats.rows[0].with_less}`)
    console.log(`  Services with >7 reviews: ${finalStats.rows[0].with_more}`)
    console.log(`  Min reviews per service: ${finalStats.rows[0].min}`)
    console.log(`  Max reviews per service: ${finalStats.rows[0].max}`)
    console.log(`  Avg reviews per service: ${finalStats.rows[0].avg}`)
    console.log('='.repeat(70))

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

redistributeReviews()

