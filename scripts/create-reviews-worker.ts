import { parentPort, workerData } from 'worker_threads'
import { Client } from 'pg'

const {
  connectionString,
  services,
  users,
  minReviews,
  maxReviews,
  REVIEW_TEXTS,
  LOCATIONS,
  schemaInfo
} = workerData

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

async function processServices() {
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  })

  try {
    await client.connect()
    
    const BATCH_SIZE = 100
    const reviewBatch: any[] = []
    let totalReviews = 0
    
    // Start with a random user index to distribute better
    let userIndex = Math.floor(Math.random() * users.length)

    for (const service of services) {
      // Random number of reviews between 4-7
      const numReviews = getRandomInt(minReviews, maxReviews)

      for (let i = 0; i < numReviews; i++) {
        // Cycle through users
        const user = users[userIndex % users.length]
        userIndex++

        // Generate review data
        const rating = getRandomInt(4, 5) // Mostly positive reviews (4-5 stars)
        const author = `${user.first_name} ${user.last_name}`
        const text = getRandomElement(REVIEW_TEXTS)
        const date = getRandomDate(180) // Reviews from last 6 months
        const location = getRandomElement(LOCATIONS)

        const hasUserId = schemaInfo.some((r: any) => r.column_name === 'user_id')
        const hasAuthorAvatar = schemaInfo.some((r: any) => r.column_name === 'author_avatar')
        const hasAuthorAvatarImageId = schemaInfo.some((r: any) => r.column_name === 'author_avatar_image_id')

        const review: any = {
          service_id: service.id,
          author,
          rating,
          date,
          text,
          author_location: location,
        }

        if (hasUserId) {
          review.user_id = user.id
        }

        if (hasAuthorAvatar) {
          review.author_avatar = null
        }

        if (hasAuthorAvatarImageId) {
          review.author_avatar_image_id = null
        }

        reviewBatch.push(review)
        totalReviews++

        // Insert batch when it reaches BATCH_SIZE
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
          parentPort?.postMessage({ type: 'progress', count: BATCH_SIZE })
        }
      }
    }

    // Insert remaining reviews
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

    // Insert remaining reviews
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
      
      parentPort?.postMessage({ type: 'progress', count: reviewBatch.length })
    }

    await client.end()
    parentPort?.postMessage({ type: 'done', totalReviews })
  } catch (error: any) {
    parentPort?.postMessage({ type: 'error', error: error.message })
    await client.end()
    process.exit(1)
  }
}

processServices()

