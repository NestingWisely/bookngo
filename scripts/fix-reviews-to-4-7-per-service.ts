import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

async function fixReviews() {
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
    console.log('🔧 FIXING REVIEWS: 4-7 PER SERVICE, ALL USERS HAVE REVIEWS\n')

    // Get all users
    const usersResult = await client.query(`SELECT id FROM users ORDER BY id`)
    const users = usersResult.rows
    console.log(`Found ${users.length} users\n`)

    // Get all services with their review counts
    const servicesResult = await client.query(`
      SELECT 
        s.id,
        COUNT(r.id) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id
      ORDER BY s.id
    `)
    const services = servicesResult.rows
    console.log(`Found ${services.length} services\n`)

    await client.query('BEGIN')

    try {
      // Step 1: Delete all existing reviews
      console.log('🗑️  Deleting all existing reviews...')
      await client.query('DELETE FROM reviews')
      console.log('✅ Deleted all reviews\n')

      // Step 2: Create 4-7 reviews for each service, using all users
      console.log('📝 Creating 4-7 reviews per service...\n')
      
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

      function getRandomDate(): string {
        const date = new Date()
        date.setDate(date.getDate() - getRandomInt(1, 180))
        return date.toISOString().split('T')[0]
      }

      let userIndex = 0
      const BATCH_SIZE = 100
      const reviewBatch: any[] = []
      let totalCreated = 0

      for (const service of services) {
        const numReviews = getRandomInt(4, 7)

        for (let i = 0; i < numReviews; i++) {
          const user = users[userIndex % users.length]
          userIndex++

          reviewBatch.push({
            service_id: service.id,
            user_id: user.id,
            author: `User ${userIndex}`,
            rating: getRandomInt(4, 5),
            date: getRandomDate(),
            text: getRandomElement(REVIEW_TEXTS),
            author_location: getRandomElement(LOCATIONS),
          })

          totalCreated++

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
            process.stdout.write(`\r  Created ${totalCreated} reviews...`)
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
      console.log(`\n\n✅ Created ${totalCreated} reviews\n`)

    } catch (error: any) {
      await client.query('ROLLBACK')
      console.error('\n❌ Error, rolled back:', error.message)
      throw error
    }

    // Verify
    const verifyResult = await client.query(`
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

    const userReviewResult = await client.query(`
      SELECT COUNT(DISTINCT user_id) as users_with_reviews
      FROM reviews
      WHERE user_id IS NOT NULL
    `)

    const stats = verifyResult.rows[0]
    console.log('='.repeat(70))
    console.log('📊 Final Statistics:\n')
    console.log(`  Total services: ${stats.total_services}`)
    console.log(`  Services with 4-7 reviews: ${stats.with_4to7}`)
    console.log(`  Min reviews per service: ${stats.min}`)
    console.log(`  Max reviews per service: ${stats.max}`)
    console.log(`  Avg reviews per service: ${stats.avg}`)
    console.log(`  Users with reviews: ${userReviewResult.rows[0].users_with_reviews} / ${users.length}`)
    console.log('='.repeat(70))

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

fixReviews()

