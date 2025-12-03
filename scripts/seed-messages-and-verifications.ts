import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

const MESSAGE_TEMPLATES = [
  "Hi! I'm interested in booking your service. Are you available this weekend?",
  "Thanks for the quick response! What are your rates?",
  "That sounds perfect. Can you accommodate a group of 5?",
  "I'd like to schedule for next Friday. Is that possible?",
  "Great! What time would work best for you?",
  "Perfect! I'll confirm the details and get back to you.",
  "Thank you so much! Looking forward to working with you.",
  "Hi, I saw your service listing and I'm very interested!",
  "Could you provide more information about your packages?",
  "What's included in the service?",
  "Do you have any availability next month?",
  "I'm planning an event and would love to book your service.",
  "Thanks for getting back to me so quickly!",
  "That works for me! Let's proceed with the booking.",
  "I have a few questions before we finalize. Can we discuss?",
  "Your reviews are excellent! I'd love to book with you.",
  "What's your cancellation policy?",
  "Do you offer any discounts for multiple bookings?",
  "I'm very interested! When can we schedule a consultation?",
  "Thank you for the detailed information. I'll review and get back to you.",
]

const VERIFICATION_TYPES = [
  'identity',
  'email',
  'phone',
  'background-check',
  'professional',
  'insurance',
  'licensed',
  'vetted',
] as const

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function getRandomDate(daysAgo: number): Date {
  const date = new Date()
  date.setDate(date.getDate() - getRandomInt(1, daysAgo))
  return date
}

async function seedMessagesAndVerifications() {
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
    console.log('📨 SEEDING MESSAGES AND VERIFICATIONS\n')

    // Get all users
    const usersResult = await client.query(`
      SELECT id, first_name, last_name, role
      FROM users
      ORDER BY id
    `)
    const users = usersResult.rows
    console.log(`Found ${users.length} users\n`)

    // Get all services with their user_ids
    const servicesResult = await client.query(`
      SELECT id, user_id, title
      FROM services
      WHERE user_id IS NOT NULL
      ORDER BY id
    `)
    const services = servicesResult.rows
    console.log(`Found ${services.length} services\n`)

    await client.query('BEGIN')

    // Step 1: Create conversations and messages
    console.log('📨 Creating conversations and messages...\n')

    let conversationsCreated = 0
    let messagesCreated = 0

    // Create conversations between service providers and potential customers
    for (const service of services) {
      if (!service.user_id) continue

      const serviceProviderId = service.user_id

      // Create 2-5 conversations per service provider
      const numConversations = getRandomInt(2, 5)

      for (let i = 0; i < numConversations; i++) {
        // Pick a random customer (different from service provider)
        let customerId: string
        let attempts = 0
        do {
          customerId = getRandomElement(users).id
          attempts++
        } while (customerId === serviceProviderId && attempts < 100)

        if (customerId === serviceProviderId) continue

        // Create conversation
        const conversationResult = await client.query(
          `INSERT INTO conversations (participant_one_id, participant_two_id, service_id, created_at)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (participant_one_id, participant_two_id, service_id) DO NOTHING
           RETURNING id`,
          [
            serviceProviderId,
            customerId,
            service.id,
            getRandomDate(90).toISOString(),
          ]
        )

        if (conversationResult.rows.length === 0) continue

        const conversationId = conversationResult.rows[0].id
        conversationsCreated++

        // Create 3-8 messages per conversation
        const numMessages = getRandomInt(3, 8)
        let lastMessageTime = getRandomDate(90)

        for (let j = 0; j < numMessages; j++) {
          // Alternate between customer and service provider
          const isCustomerMessage = j % 2 === 0
          const senderId = isCustomerMessage ? customerId : serviceProviderId
          const recipientId = isCustomerMessage ? serviceProviderId : customerId

          // Add some time between messages (1 hour to 2 days)
          const hoursBetween = getRandomInt(1, 48)
          lastMessageTime = new Date(lastMessageTime.getTime() + hoursBetween * 60 * 60 * 1000)

          // Mark as read if it's not the last message
          const isRead = j < numMessages - 1
          const readAt = isRead ? new Date(lastMessageTime.getTime() + getRandomInt(5, 60) * 60 * 1000) : null

          await client.query(
            `INSERT INTO messages (conversation_id, sender_id, recipient_id, content, is_read, read_at, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              conversationId,
              senderId,
              recipientId,
              getRandomElement(MESSAGE_TEMPLATES),
              isRead,
              readAt,
              lastMessageTime.toISOString(),
            ]
          )
          messagesCreated++
        }
      }
    }

    console.log(`✅ Created ${conversationsCreated} conversations`)
    console.log(`✅ Created ${messagesCreated} messages\n`)

    // Step 2: Create user verifications
    console.log('✅ Creating user verifications...\n')

    let verificationsCreated = 0

    for (const user of users) {
      // All users get email verification
      await client.query(
        `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
         VALUES ($1, 'email', true, $2, $2)
         ON CONFLICT (user_id, verification_type) DO UPDATE
         SET is_verified = true, verified_at = $2, updated_at = NOW()`,
        [user.id, getRandomDate(180).toISOString()]
      )
      verificationsCreated++

      // Service providers get additional verifications
      const isServiceProvider = services.some((s) => s.user_id === user.id)

      if (isServiceProvider) {
        // Phone verification (80% of service providers)
        if (Math.random() < 0.8) {
          await client.query(
            `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
             VALUES ($1, 'phone', true, $2, $2)
             ON CONFLICT (user_id, verification_type) DO UPDATE
             SET is_verified = true, verified_at = $2, updated_at = NOW()`,
            [user.id, getRandomDate(150).toISOString()]
          )
          verificationsCreated++
        }

        // Identity verification (70% of service providers)
        if (Math.random() < 0.7) {
          await client.query(
            `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
             VALUES ($1, 'identity', true, $2, $2)
             ON CONFLICT (user_id, verification_type) DO UPDATE
             SET is_verified = true, verified_at = $2, updated_at = NOW()`,
            [user.id, getRandomDate(120).toISOString()]
          )
          verificationsCreated++
        }

        // Professional verification (60% of service providers)
        if (Math.random() < 0.6) {
          await client.query(
            `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
             VALUES ($1, 'professional', true, $2, $2)
             ON CONFLICT (user_id, verification_type) DO UPDATE
             SET is_verified = true, verified_at = $2, updated_at = NOW()`,
            [user.id, getRandomDate(100).toISOString()]
          )
          verificationsCreated++
        }

        // Vetted verification (50% of service providers with >5 services)
        const userServiceCount = services.filter((s) => s.user_id === user.id).length
        if (userServiceCount > 5 && Math.random() < 0.5) {
          await client.query(
            `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
             VALUES ($1, 'vetted', true, $2, $2)
             ON CONFLICT (user_id, verification_type) DO UPDATE
             SET is_verified = true, verified_at = $2, updated_at = NOW()`,
            [user.id, getRandomDate(90).toISOString()]
          )
          verificationsCreated++
        }

        // Background check (40% of service providers)
        if (Math.random() < 0.4) {
          await client.query(
            `INSERT INTO user_verifications (user_id, verification_type, is_verified, verified_at, created_at)
             VALUES ($1, 'background-check', true, $2, $2)
             ON CONFLICT (user_id, verification_type) DO UPDATE
             SET is_verified = true, verified_at = $2, updated_at = NOW()`,
            [user.id, getRandomDate(80).toISOString()]
          )
          verificationsCreated++
        }
      }
    }

    console.log(`✅ Created ${verificationsCreated} verifications\n`)

    await client.query('COMMIT')
    console.log('✅ Transaction committed successfully\n')

    console.log('='.repeat(70))
    console.log('📊 FINAL STATISTICS\n')

    // Verify conversations
    const conversationsCount = await client.query(`SELECT COUNT(*) as count FROM conversations`)
    console.log(`  Total conversations: ${conversationsCount.rows[0].count}`)

    // Verify messages
    const messagesCount = await client.query(`SELECT COUNT(*) as count FROM messages`)
    console.log(`  Total messages: ${messagesCount.rows[0].count}`)

    // Verify verifications
    const verificationsCount = await client.query(`SELECT COUNT(*) as count FROM user_verifications WHERE is_verified = true`)
    console.log(`  Total verified badges: ${verificationsCount.rows[0].count}`)

    // Sample response time calculation
    const sampleUser = users[0]
    if (sampleUser) {
      const responseTimeResult = await client.query(
        `SELECT calculate_user_response_time($1) as avg_hours`,
        [sampleUser.id]
      )
      const avgHours = parseFloat(responseTimeResult.rows[0].avg_hours)
      console.log(`  Sample user response time: ${avgHours.toFixed(1)} hours`)

      const responseRateResult = await client.query(
        `SELECT calculate_user_response_rate($1) as rate`,
        [sampleUser.id]
      )
      const rate = parseFloat(responseRateResult.rows[0].rate)
      console.log(`  Sample user response rate: ${rate.toFixed(1)}%`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Seeding complete! All data is now in Supabase.')
    console.log('='.repeat(70))
  } catch (error: any) {
    await client.query('ROLLBACK')
    console.error('❌ Error during seeding:', error.message)
    console.error(error.stack)
    process.exit(1)
  } finally {
    await client.end()
  }
}

seedMessagesAndVerifications().catch(console.error)

