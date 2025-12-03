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

async function distributeToAllUsers() {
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
    console.log('🔄 DISTRIBUTING REVIEWS TO ALL 2000 USERS (MAX 16 PER USER)\n')

    // Get all users
    const usersResult = await client.query(`SELECT id, first_name, last_name FROM users ORDER BY id`)
    const users = usersResult.rows
    console.log(`Found ${users.length} users\n`)

    // Get current review counts per user - use actual review data
    const existingReviews = await client.query(`
      SELECT user_id, COUNT(*) as review_count
      FROM reviews
      WHERE user_id IS NOT NULL
      GROUP BY user_id
    `)
    
    const userReviewMap = new Map<string, number>()
    existingReviews.rows.forEach((row: any) => {
      userReviewMap.set(row.user_id, parseInt(row.review_count))
    })
    
    // Create user review counts array
    const userReviewCounts = users.map((user: any) => ({
      user_id: user.id,
      review_count: userReviewMap.get(user.id) || 0
    }))

    // Get services that need reviews (to maintain 4-7 per service)
    const serviceReviewCounts = await client.query(`
      SELECT 
        s.id as service_id,
        COALESCE(COUNT(r.id), 0) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id
      HAVING COALESCE(COUNT(r.id), 0) < 7
      ORDER BY s.id
    `)

    console.log(`Services available for reviews: ${serviceReviewCounts.rows.length}\n`)

    await client.query('BEGIN')

    try {
      const BATCH_SIZE = 100
      const reviewBatch: any[] = []
      let serviceIndex = 0
      let created = 0

      // For each user, ensure they have 16 reviews
      for (const userRow of userReviewCounts) {
        const currentCount = userRow.review_count
        const needed = 16 - currentCount

        if (needed <= 0) continue // User already has 16 reviews

        // Get user details
        const user = users.find((u: any) => u.id === userRow.user_id)
        if (!user) continue

        for (let i = 0; i < needed; i++) {
          // Find a service that needs reviews (has less than 7)
          if (serviceReviewCounts.rows.length === 0) break

          const service = serviceReviewCounts.rows[serviceIndex % serviceReviewCounts.rows.length]
          serviceIndex++

          // Update service review count
          const serviceCount = parseInt(service.review_count)
          service.review_count = (serviceCount + 1).toString()

          // Remove service if it reaches 7 reviews
          if (serviceCount + 1 >= 7) {
            const index = serviceReviewCounts.rows.findIndex(s => s.service_id === service.service_id)
            if (index > -1) {
              serviceReviewCounts.rows.splice(index, 1)
            }
          }

          reviewBatch.push({
            service_id: service.service_id,
            user_id: user.id,
            author: `${user.first_name} ${user.last_name}`,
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

    console.log('='.repeat(70))
    console.log('📊 FINAL USER STATISTICS\n')
    console.log(`  Total users: ${finalUserStats.rows[0].total_users}`)
    console.log(`  Users with 16 reviews: ${finalUserStats.rows[0].users_with_16}`)
    console.log(`  Users with <16 reviews: ${finalUserStats.rows[0].users_with_less}`)
    console.log(`  Users with >16 reviews: ${finalUserStats.rows[0].users_with_more}`)
    console.log(`  Min reviews per user: ${finalUserStats.rows[0].min}`)
    console.log(`  Max reviews per user: ${finalUserStats.rows[0].max}`)
    console.log(`  Avg reviews per user: ${finalUserStats.rows[0].avg}`)
    console.log('='.repeat(70))

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

distributeToAllUsers()

