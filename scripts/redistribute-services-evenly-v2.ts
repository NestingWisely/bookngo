import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function redistributeServices() {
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
    console.log('🔄 REDISTRIBUTING SERVICES EVENLY ACROSS CATEGORIES\n')

    // Get all categories
    const categoriesResult = await client.query(`
      SELECT id, name, slug
      FROM categories
      ORDER BY name
    `)

    const categories = categoriesResult.rows
    console.log(`Found ${categories.length} categories\n`)

    // Get all services
    const servicesResult = await client.query(`
      SELECT id, title, category_id
      FROM services
      ORDER BY id
    `)

    const services = servicesResult.rows
    console.log(`Found ${services.length} total services\n`)

    // Calculate target distribution
    const totalServices = services.length
    const targetPerCategory = Math.floor(totalServices / categories.length)
    const remainder = totalServices % categories.length

    console.log(`Target: ${targetPerCategory} services per category`)
    if (remainder > 0) {
      console.log(`Remainder: ${remainder} services will be distributed to first ${remainder} categories`)
    }
    console.log('')

    // Create distribution plan
    const distribution: Array<{ categoryId: string; categoryName: string; targetCount: number; serviceIds: string[] }> = []
  
    categories.forEach((category: any, index: number) => {
      const targetCount = targetPerCategory + (index < remainder ? 1 : 0)
      distribution.push({
        categoryId: category.id,
        categoryName: category.name,
        targetCount,
        serviceIds: []
      })
    })

    // Distribute services round-robin style
    let serviceIndex = 0
    for (let round = 0; round < Math.max(...distribution.map(d => d.targetCount)); round++) {
      for (let catIndex = 0; catIndex < distribution.length; catIndex++) {
        if (serviceIndex >= services.length) break
        if (distribution[catIndex].serviceIds.length < distribution[catIndex].targetCount) {
          distribution[catIndex].serviceIds.push(services[serviceIndex].id)
          serviceIndex++
        }
      }
      if (serviceIndex >= services.length) break
    }

    console.log('📋 Distribution Plan:\n')
    distribution.forEach(d => {
      console.log(`  ${d.categoryName.padEnd(25)} | ${d.serviceIds.length.toString().padStart(4)} services`)
    })

    console.log('\n' + '='.repeat(70))
    console.log('🔄 Updating services...\n')

    // Start transaction
    await client.query('BEGIN')

    try {
      // First, clear all category assignments
      await client.query('UPDATE services SET category_id = NULL')
      console.log('  ✅ Cleared all existing category assignments\n')

      // Update services in batches
      for (const dist of distribution) {
        if (dist.serviceIds.length === 0) continue

        // Update all services for this category in one query
        const placeholders = dist.serviceIds.map((_, i) => `$${i + 1}`).join(', ')
        const updateQuery = `
          UPDATE services
          SET category_id = $${dist.serviceIds.length + 1}
          WHERE id IN (${placeholders})
        `
        
        await client.query(updateQuery, [...dist.serviceIds, dist.categoryId])
        console.log(`  ✅ ${dist.categoryName}: Assigned ${dist.serviceIds.length} services`)
      }

      // Commit transaction
      await client.query('COMMIT')
      console.log('\n✅ Transaction committed successfully\n')

    } catch (error: any) {
      await client.query('ROLLBACK')
      console.error('❌ Error during update, transaction rolled back:', error.message)
      throw error
    }

    // Verify the new distribution
    console.log('='.repeat(70))
    console.log('🔍 Verifying new distribution...\n')

    const verifyResult = await client.query(`
      SELECT 
        c.id,
        c.name,
        COUNT(s.id) as service_count
      FROM categories c
      LEFT JOIN services s ON s.category_id = c.id
      GROUP BY c.id, c.name
      ORDER BY c.name
    `)

    console.log('📊 Final Distribution:\n')
    verifyResult.rows.forEach((row: any) => {
      console.log(`  ${row.name.padEnd(25)} | ${row.service_count.toString().padStart(4)} services`)
    })

    const unassignedResult = await client.query(`
      SELECT COUNT(*) as count
      FROM services
      WHERE category_id IS NULL
    `)
    const unassigned = parseInt(unassignedResult.rows[0].count)
    if (unassigned > 0) {
      console.log(`\n  ${'Unassigned'.padEnd(25)} | ${unassigned.toString().padStart(4)} services`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Redistribution complete and verified!\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

redistributeServices()

