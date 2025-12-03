import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

const REVIEW_TEXTS = [
  "Great service! Highly recommend.",
  "Excellent experience. Very professional.",
  "Outstanding service! Exceeded expectations.",
  "Very satisfied. Would use again.",
  "Professional and timely delivery.",
  "Amazing quality. Worth every penny.",
  "Top-notch service! Highly recommend!",
]

const LOCATIONS = [
  "Baltimore, MD", "New York, NY", "Los Angeles, CA", "Chicago, IL",
  "Houston, TX", "Phoenix, AZ", "Philadelphia, PA", "San Diego, CA",
]

function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)]
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function getRandomDate(): string {
  const date = new Date()
  date.setDate(date.getDate() - getRandomInt(1, 180))
  return date.toISOString().split('T')[0]
}

async function fixReviewsDistribution() {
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
    console.log('🔧 FIXING REVIEWS: CAPPING AT 16 PER USER, DISTRIBUTING TO ALL USERS\n')

    // Step 1: Cap each user at 16 reviews
    console.log('Step 1: Capping users at 16 reviews...\n')
    
    await client.query('BEGIN')
    
    try {
      // Delete excess reviews (keep only 16 per user)
      const deleteResult = await client.query(`
        DELETE FROM reviews
        WHERE id IN (
          SELECT id
          FROM (
            SELECT 
              id,
              ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) as rn
            FROM reviews
            WHERE user_id IS NOT NULL
          ) ranked
          WHERE rn > 16
        )
      `)
      
      console.log(`✅ Deleted ${deleteResult.rowCount} excess reviews\n`)
      
      await client.query('COMMIT')
    } catch (error: any) {
      await client.query('ROLLBACK')
      throw error
    }

    // Step 2: Get current distribution
    const userReviewCounts = await client.query(`
      SELECT 
        u.id as user_id,
        COALESCE(COUNT(r.id), 0) as review_count
      FROM users u
      LEFT JOIN reviews r ON r.user_id = u.id
      GROUP BY u.id
      ORDER BY u.id
    `)

    const usersNeedingReviews = userReviewCounts.rows.filter((row: any) => 
      parseInt(row.review_count) < 16
    )
    const usersAtMax = userReviewCounts.rows.filter((row: any) => 
      parseInt(row.review_count) === 16
    )

    console.log(`Users at max (16 reviews): ${usersAtMax.length}`)
    console.log(`Users needing more reviews: ${usersNeedingReviews.length}\n`)

    // Step 3: Get services that need reviews (to maintain 4-7 per service)
    const serviceReviewCounts = await client.query(`
      SELECT 
        s.id as service_id,
        COALESCE(COUNT(r.id), 0) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id
      ORDER BY s.id
    `)

    const servicesNeedingReviews = serviceReviewCounts.rows.filter((row: any) => {
      const count = parseInt(row.review_count)
      return count < 4
    })

    console.log(`Services needing reviews (to reach 4-7): ${servicesNeedingReviews.length}\n`)

    // Step 4: Create reviews for users who need them, using services that need reviews
    if (usersNeedingReviews.length > 0 && servicesNeedingReviews.length > 0) {
      console.log('Step 2: Creating reviews for users who need them...\n')
      
      await client.query('BEGIN')
      
      try {
        const BATCH_SIZE = 100
        const reviewBatch: any[] = []
        let serviceIndex = 0
        let created = 0

        for (const userRow of usersNeedingReviews) {
          const currentCount = parseInt(userRow.review_count)
          const needed = 16 - currentCount

          for (let i = 0; i < needed; i++) {
            // Find a service that needs reviews
            if (servicesNeedingReviews.length === 0) break
            
            const service = servicesNeedingReviews[serviceIndex % servicesNeedingReviews.length]
            serviceIndex++

            // Update service review count
            const serviceCount = parseInt(service.review_count)
            service.review_count = (serviceCount + 1).toString()
            
            // Remove service from list if it reaches 7 reviews
            if (serviceCount + 1 >= 7) {
              const index = servicesNeedingReviews.indexOf(service)
              if (index > -1) {
                servicesNeedingReviews.splice(index, 1)
              }
            }

            reviewBatch.push({
              service_id: service.service_id,
              user_id: userRow.user_id,
              author: `User ${userRow.user_id.substring(0, 8)}`,
              rating: getRandomInt(4, 5),
              date: getRandomDate(),
              text: getRandomElement(REVIEW_TEXTS),
              author_location: getRandomElement(LOCATIONS),
            })

            created++

            if (reviewBatch.length >= BATCH_SIZE) {
              const columns = Object.keys(reviewBatch[0])
              const placeholders = reviewBatch.map((_, idx) => {
                const rowPlaceholders = columns.map((_, colIdx) => 
                  `$${idx * columns.length + colIdx + 1}`
                ).join(', ')
                return `(${rowPlaceholders})`
              }).join(', ')

              const values = reviewBatch.flatMap(r => columns.map(col => r[col]))
              const columnNames = columns.join(', ')

              await client.query(`
                INSERT INTO reviews (${columnNames})
                VALUES ${placeholders}
              `, values)

              reviewBatch.length = 0
              process.stdout.write(`\r  Created ${created} reviews...`)
            }
          }
        }

        // Insert remaining
        if (reviewBatch.length > 0) {
          const columns = Object.keys(reviewBatch[0])
          const placeholders = reviewBatch.map((_, idx) => {
            const rowPlaceholders = columns.map((_, colIdx) => 
              `$${idx * columns.length + colIdx + 1}`
            ).join(', ')
            return `(${rowPlaceholders})`
          }).join(', ')

          const values = reviewBatch.flatMap(r => columns.map(col => r[col]))
          const columnNames = columns.join(', ')

          await client.query(`
            INSERT INTO reviews (${columnNames})
            VALUES ${placeholders}
          `, values)
        }

        await client.query('COMMIT')
        console.log(`\n\n✅ Created ${created} reviews\n`)

      } catch (error: any) {
        await client.query('ROLLBACK')
        console.error('\n❌ Error, rolled back:', error.message)
        throw error
      }
    }

    // Final verification
    const finalUserStats = await client.query(`
      SELECT 
        COUNT(*) as total_users,
        COUNT(CASE WHEN review_count = 16 THEN 1 END) as users_with_16,
        COUNT(CASE WHEN review_count < 16 THEN 1 END) as users_with_less,
        COUNT(CASE WHEN review_count > 16 THEN 1 END) as users_with_more,
        MIN(review_count) as min,
        MAX(review_count) as max,
        ROUND(AVG(review_count), 2) as avg
      FROM (
        SELECT u.id, COALESCE(COUNT(r.id), 0) as review_count
        FROM users u
        LEFT JOIN reviews r ON r.user_id = u.id
        GROUP BY u.id
      ) counts
    `)

    const finalServiceStats = await client.query(`
      SELECT 
        COUNT(*) as total_services,
        COUNT(CASE WHEN review_count >= 4 AND review_count <= 7 THEN 1 END) as with_4to7,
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
    console.log('Users:')
    console.log(`  Total users: ${finalUserStats.rows[0].total_users}`)
    console.log(`  Users with 16 reviews: ${finalUserStats.rows[0].users_with_16}`)
    console.log(`  Users with <16 reviews: ${finalUserStats.rows[0].users_with_less}`)
    console.log(`  Users with >16 reviews: ${finalUserStats.rows[0].users_with_more}`)
    console.log(`  Min reviews per user: ${finalUserStats.rows[0].min}`)
    console.log(`  Max reviews per user: ${finalUserStats.rows[0].max}`)
    console.log(`  Avg reviews per user: ${finalUserStats.rows[0].avg}`)
    console.log('\nServices:')
    console.log(`  Total services: ${finalServiceStats.rows[0].total_services}`)
    console.log(`  Services with 4-7 reviews: ${finalServiceStats.rows[0].with_4to7}`)
    console.log(`  Min reviews per service: ${finalServiceStats.rows[0].min}`)
    console.log(`  Max reviews per service: ${finalServiceStats.rows[0].max}`)
    console.log(`  Avg reviews per service: ${finalServiceStats.rows[0].avg}`)
    console.log('='.repeat(70))

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

fixReviewsDistribution()

