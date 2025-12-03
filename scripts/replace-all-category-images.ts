import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

// Category image URLs - each category gets a unique image
const CATEGORY_IMAGES: Record<string, string> = {
  'Photography': 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400&h=500&fit=crop',
  'Chefs': 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=400&h=500&fit=crop',
  'Massage': 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400&h=500&fit=crop',
  'Training': 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400&h=500&fit=crop',
  'Makeup': 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=400&h=500&fit=crop',
  'Spa treatments': 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=400&h=500&fit=crop',
  'Catering': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=500&fit=crop',
  'Prepared meals': 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=400&h=500&fit=crop',
  'Hair': 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=400&h=500&fit=crop',
  'Nails': 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400&h=500&fit=crop',
}

async function replaceAllCategoryImages() {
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
    console.log('🔄 REPLACING ALL CATEGORY IMAGES WITH NEW UNIQUE IMAGES\n')

    // Get all categories
    const categories = await client.query(`
      SELECT id, name, slug, image_id
      FROM categories
      ORDER BY name
    `)

    console.log(`Found ${categories.rows.length} categories\n`)

    for (const category of categories.rows) {
      const categoryName = category.name
      const imageUrl = CATEGORY_IMAGES[categoryName]
      
      if (!imageUrl) {
        console.log(`⚠️  No image URL defined for category: ${categoryName}`)
        continue
      }

      console.log(`Processing: ${categoryName}`)

      // Check if image with this URL already exists
      let imageResult = await client.query(`
        SELECT id FROM images WHERE url = $1 LIMIT 1
      `, [imageUrl])

      let imageId: string

      if (imageResult.rows.length > 0) {
        // Image exists, but we need a NEW unique one
        // Create a new image with a unique identifier
        const newImageResult = await client.query(`
          INSERT INTO images (url, alt_text, user_id)
          VALUES ($1, $2, NULL)
          RETURNING id
        `, [
          imageUrl,
          `Category image for ${categoryName} - ${new Date().toISOString()}`
        ])
        imageId = newImageResult.rows[0].id
        console.log(`  ✅ Created NEW unique image: ${imageId}`)
      } else {
        // Create new image
        const newImageResult = await client.query(`
          INSERT INTO images (url, alt_text, user_id)
          VALUES ($1, $2, NULL)
          RETURNING id
        `, [
          imageUrl,
          `Category image for ${categoryName}`
        ])
        imageId = newImageResult.rows[0].id
        console.log(`  ✅ Created new image: ${imageId}`)
      }

      // Update category with new image_id
      await client.query(`
        UPDATE categories
        SET image_id = $1
        WHERE id = $2
      `, [imageId, category.id])

      console.log(`  ✅ Updated category ${categoryName} with new image\n`)
    }

    // Verify no image reuse
    console.log('='.repeat(70))
    console.log('🔍 VERIFYING NO IMAGE REUSE:\n')
    
    const reuseCheck = await client.query(`
      SELECT 
        c.image_id,
        COUNT(*) as usage_count,
        array_agg(c.name ORDER BY c.name) as category_names
      FROM categories c
      WHERE c.image_id IS NOT NULL
      GROUP BY c.image_id
      HAVING COUNT(*) > 1
    `)

    if (reuseCheck.rows.length > 0) {
      console.log('❌ ERROR: Some images are still being reused:\n')
      for (const row of reuseCheck.rows) {
        console.log(`  Image ${row.image_id} used by: ${row.category_names.join(', ')}`)
      }
    } else {
      console.log('✅ SUCCESS: All categories have unique images!\n')
    }

    // Show final status
    const finalCategories = await client.query(`
      SELECT 
        c.name,
        c.image_id,
        i.url
      FROM categories c
      LEFT JOIN images i ON c.image_id = i.id
      ORDER BY c.name
    `)

    console.log('📋 Final Category Images:\n')
    for (const row of finalCategories.rows) {
      console.log(`  ${row.name.padEnd(25)} | Image ID: ${row.image_id || 'NULL'}`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Complete! All category images replaced with new unique images\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

replaceAllCategoryImages()

