import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkCategoryImages() {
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
    console.log('🔍 CHECKING CATEGORY IMAGES\n')

    // Check categories and their images
    const categories = await client.query(`
      SELECT 
        c.id,
        c.name,
        c.slug,
        c.image_id,
        i.id as image_table_id,
        i.url as image_url,
        COUNT(*) OVER (PARTITION BY c.image_id) as image_usage_count
      FROM categories c
      LEFT JOIN images i ON c.image_id = i.id
      ORDER BY c.name
    `)

    console.log('📋 Categories and their images:\n')
    const imageUsage = new Map<string, string[]>()
    
    for (const row of categories.rows) {
      const imageId = row.image_id || 'NULL'
      const categoryName = row.name
      
      if (!imageUsage.has(imageId)) {
        imageUsage.set(imageId, [])
      }
      imageUsage.get(imageId)!.push(categoryName)
      
      console.log(`  ${categoryName.padEnd(25)} | Image ID: ${imageId || 'NULL'.padEnd(36)} | URL: ${row.image_url || 'N/A'}`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('🔍 CHECKING FOR IMAGE REUSE:\n')
    
    let hasReuse = false
    for (const [imageId, categories] of imageUsage.entries()) {
      if (imageId !== 'NULL' && categories.length > 1) {
        hasReuse = true
        console.log(`⚠️  Image ${imageId} is used by ${categories.length} categories:`)
        categories.forEach(cat => console.log(`     - ${cat}`))
        console.log('')
      }
    }

    if (!hasReuse) {
      console.log('✅ No image reuse detected - each category has its own image\n')
    } else {
      console.log('❌ Image reuse detected! Categories are sharing images.\n')
    }

    // Check for categories without images
    const categoriesWithoutImages = categories.rows.filter(c => !c.image_id)
    if (categoriesWithoutImages.length > 0) {
      console.log('⚠️  Categories without images:\n')
      categoriesWithoutImages.forEach(c => {
        console.log(`     - ${c.name} (${c.slug})`)
      })
      console.log('')
    }

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

checkCategoryImages()

