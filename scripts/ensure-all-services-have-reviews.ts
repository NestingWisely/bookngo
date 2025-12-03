import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

const REVIEW_TEXTS = [
  "Great service! Highly recommend to anyone looking for quality work.",
  "Excellent experience from start to finish. Very professional and timely.",
  "Outstanding service! Exceeded my expectations in every way.",
  "Very satisfied with the results. Would definitely use again.",
  "Professional, courteous, and delivered exactly what was promised.",
  "Amazing quality and attention to detail. Worth every penny.",
  "Top-notch service! The team was friendly and efficient.",
  "Impressed with the level of professionalism. Highly recommend!",
  "Great value for money. The service was excellent.",
  "Very happy with the outcome. Professional and reliable.",
  "Excellent communication throughout. Very pleased with results.",
  "Outstanding work! Would definitely book again in the future.",
  "Great experience overall. The service was exactly as described.",
  "Professional service with great attention to detail.",
  "Very satisfied! The team went above and beyond.",
  "Excellent quality and service. Highly recommend!",
  "Great value and excellent results. Very happy!",
  "Professional, reliable, and delivered on time. Perfect!",
  "Amazing service! Exceeded all my expectations.",
  "Outstanding experience. Would definitely use again.",
]

const LOCATIONS = [
  "Baltimore, MD", "New York, NY", "Los Angeles, CA", "Chicago, IL",
  "Houston, TX", "Phoenix, AZ", "Philadelphia, PA", "San Antonio, TX",
  "San Diego, CA", "Dallas, TX", "San Jose, CA", "Austin, TX",
  "Jacksonville, FL", "Fort Worth, TX", "Columbus, OH", "Charlotte, NC",
  "San Francisco, CA", "Indianapolis, IN", "Seattle, WA", "Denver, CO",
]

function getRandomElement<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)]
}

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function getRandomDate(daysAgo: number = 365): string {
  const date = new Date()
  date.setDate(date.getDate() - getRandomInt(1, daysAgo))
  return date.toISOString().split('T')[0]
}

async function ensureAllServicesHaveReviews() {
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
    console.log('📝 ENSURING ALL SERVICES HAVE 4-7 REVIEWS\n')

    // Get all users
    const usersResult = await client.query(`
      SELECT id, first_name, last_name
      FROM users
      ORDER BY id
    `)
    const users = usersResult.rows
    console.log(`Found ${users.length} users\n`)

    // Get services and their current review counts
    const servicesResult = await client.query(`
      SELECT 
        s.id,
        s.title,
        COALESCE(COUNT(r.id), 0) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id, s.title
      ORDER BY s.id
    `)
    const services = servicesResult.rows
    console.log(`Found ${services.length} services\n`)

    // Find services that need more reviews
    const servicesNeedingReviews = services.filter((s: any) => {
      const count = parseInt(s.review_count)
      return count < 4
    })

    console.log(`Services needing reviews: ${servicesNeedingReviews.length}\n`)

    if (servicesNeedingReviews.length === 0) {
      console.log('✅ All services already have at least 4 reviews!')
      await client.end()
      process.exit(0)
    }

    // Calculate how many reviews each service needs (to reach 4-7)
    const reviewsToCreate: Array<{ serviceId: string; needed: number }> = []
    servicesNeedingReviews.forEach((service: any) => {
      const current = parseInt(service.review_count)
      const target = getRandomInt(4, 7)
      const needed = Math.max(0, target - current)
      if (needed > 0) {
        reviewsToCreate.push({ serviceId: service.id, needed })
      }
    })

    const totalNeeded = reviewsToCreate.reduce((sum, item) => sum + item.needed, 0)
    console.log(`Total reviews to create: ${totalNeeded}\n`)

    console.log('='.repeat(70))
    console.log('🔄 Creating reviews...\n')

    await client.query('BEGIN')

    try {
      const BATCH_SIZE = 100
      const reviewBatch: any[] = []
      let userIndex = 0
      let created = 0

      for (const item of reviewsToCreate) {
        for (let i = 0; i < item.needed; i++) {
          const user = users[userIndex % users.length]
          userIndex++

          const rating = getRandomInt(4, 5)
          const author = `${user.first_name} ${user.last_name}`
          const text = getRandomElement(REVIEW_TEXTS)
          const date = getRandomDate(180)
          const location = getRandomElement(LOCATIONS)

          reviewBatch.push({
            service_id: item.serviceId,
            author,
            rating,
            date,
            text,
            author_location: location,
            user_id: user.id,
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
            process.stdout.write(`\r  Created ${created} / ${totalNeeded} reviews...`)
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

    // Verify
    const verifyResult = await client.query(`
      SELECT 
        COUNT(*) as total_services,
        COUNT(CASE WHEN review_count >= 4 THEN 1 END) as services_with_4plus,
        COUNT(CASE WHEN review_count < 4 THEN 1 END) as services_with_less
      FROM (
        SELECT s.id, COALESCE(COUNT(r.id), 0) as review_count
        FROM services s
        LEFT JOIN reviews r ON r.service_id = s.id
        GROUP BY s.id
      ) counts
    `)

    const stats = verifyResult.rows[0]
    console.log('='.repeat(70))
    console.log('📊 Final Statistics:\n')
    console.log(`  Total services: ${stats.total_services}`)
    console.log(`  Services with 4+ reviews: ${stats.services_with_4plus}`)
    console.log(`  Services with <4 reviews: ${stats.services_with_less}`)
    console.log('='.repeat(70))

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

ensureAllServicesHaveReviews()

