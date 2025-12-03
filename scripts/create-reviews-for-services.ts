import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { Worker } from 'worker_threads'
import { cpus } from 'os'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

// Sample review texts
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

// Sample locations
const LOCATIONS = [
  "Baltimore, MD",
  "New York, NY",
  "Los Angeles, CA",
  "Chicago, IL",
  "Houston, TX",
  "Phoenix, AZ",
  "Philadelphia, PA",
  "San Antonio, TX",
  "San Diego, CA",
  "Dallas, TX",
  "San Jose, CA",
  "Austin, TX",
  "Jacksonville, FL",
  "Fort Worth, TX",
  "Columbus, OH",
  "Charlotte, NC",
  "San Francisco, CA",
  "Indianapolis, IN",
  "Seattle, WA",
  "Denver, CO",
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

async function createReviews() {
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
    console.log('📝 CREATING REVIEWS FOR ALL SERVICES (PARALLEL PROCESSING)\n')

    // Get all users
    const usersResult = await client.query(`
      SELECT id, first_name, last_name, email
      FROM users
      ORDER BY id
    `)

    const users = usersResult.rows
    console.log(`Found ${users.length} users\n`)

    // Get all services
    const servicesResult = await client.query(`
      SELECT id, title
      FROM services
      ORDER BY id
    `)

    const services = servicesResult.rows
    console.log(`Found ${services.length} services\n`)

    // Check reviews table schema
    const schemaResult = await client.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'reviews'
      ORDER BY ordinal_position
    `)

    console.log('Reviews table columns:')
    schemaResult.rows.forEach((row: any) => {
      console.log(`  - ${row.column_name} (${row.data_type}, nullable: ${row.is_nullable})`)
    })
    console.log('')

    // Calculate reviews per service (4-7)
    const minReviews = 4
    const maxReviews = 7

    // Determine number of workers (use CPU count, but cap at reasonable number)
    const numWorkers = Math.min(cpus().length, 8)
    console.log(`Using ${numWorkers} parallel workers\n`)

    // Split services across workers
    const servicesPerWorker = Math.ceil(services.length / numWorkers)
    const workerPromises: Promise<any>[] = []
    let totalReviews = 0

    console.log('='.repeat(70))
    console.log('🔄 Creating reviews in parallel...\n')

    for (let i = 0; i < numWorkers; i++) {
      const start = i * servicesPerWorker
      const end = Math.min(start + servicesPerWorker, services.length)
      const workerServices = services.slice(start, end)

      if (workerServices.length === 0) continue

      const worker = new Worker(join(__dirname, 'create-reviews-worker.ts'), {
        workerData: {
          connectionString,
          services: workerServices,
          users,
          minReviews,
          maxReviews,
          REVIEW_TEXTS,
          LOCATIONS,
          schemaInfo: schemaResult.rows
        }
      })

      let workerReviews = 0
      const workerPromise = new Promise((resolve, reject) => {
        worker.on('message', (msg) => {
          if (msg.type === 'progress') {
            workerReviews += msg.count
            totalReviews += msg.count
            process.stdout.write(`\r  Created ${totalReviews} reviews...`)
          } else if (msg.type === 'done') {
            resolve(workerReviews)
          } else if (msg.type === 'error') {
            reject(new Error(msg.error))
          }
        })

        worker.on('error', reject)
        worker.on('exit', (code) => {
          if (code !== 0) {
            reject(new Error(`Worker stopped with exit code ${code}`))
          }
        })
      })

      workerPromises.push(workerPromise)
    }

    // Wait for all workers to complete
    await Promise.all(workerPromises)
    console.log(`\n\n✅ All workers completed successfully`)
    console.log(`   Total reviews created: ${totalReviews}\n`)

    // Verify distribution
    console.log('='.repeat(70))
    console.log('🔍 Verifying review distribution...\n')

    // Check reviews per service
    const serviceReviewCount = await client.query(`
      SELECT 
        s.id,
        s.title,
        COUNT(r.id) as review_count
      FROM services s
      LEFT JOIN reviews r ON r.service_id = s.id
      GROUP BY s.id, s.title
      ORDER BY review_count DESC
      LIMIT 10
    `)

    console.log('Top 10 services by review count:')
    serviceReviewCount.rows.forEach((row: any) => {
      console.log(`  ${row.title.substring(0, 40).padEnd(40)} | ${row.review_count} reviews`)
    })

    // Check reviews per user
    const userReviewCount = await client.query(`
      SELECT 
        COUNT(DISTINCT user_id) as users_with_reviews,
        COUNT(*) as total_reviews
      FROM reviews
      WHERE user_id IS NOT NULL
    `)

    const totalUsersResult = await client.query(`SELECT COUNT(*) as total FROM users`)
    const totalUsers = parseInt(totalUsersResult.rows[0].total)
    const usersWithReviews = parseInt(userReviewCount.rows[0].users_with_reviews)

    console.log(`\nUsers with reviews: ${usersWithReviews} / ${totalUsers}`)
    console.log(`Total reviews: ${userReviewCount.rows[0].total_reviews}`)

    console.log('\n' + '='.repeat(70))
    console.log('✅ Review creation complete!\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

createReviews()

