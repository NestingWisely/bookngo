import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

// NEW unique image URLs for each category - completely different images
const NEW_CATEGORY_IMAGES: Record<string, string> = {
  'Photography': 'https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?w=400&h=500&fit=crop',
  'Chefs': 'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=400&h=500&fit=crop',
  'Massage': 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400&h=500&fit=crop',
  'Training': 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400&h=500&fit=crop',
  'Makeup': 'https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=400&h=500&fit=crop',
  'Spa treatments': 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=400&h=500&fit=crop',
  'Catering': 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400&h=500&fit=crop',
  'Prepared meals': 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=500&fit=crop',
  'Hair': 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400&h=500&fit=crop',
  'Nails': 'https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400&h=500&fit=crop',
}

async function replaceCategoryImages() {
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
      const newImageUrl = NEW_CATEGORY_IMAGES[categoryName]
      
      if (!newImageUrl) {
        console.log(`⚠️  No image URL defined for category: ${categoryName}`)
        continue
      }

      console.log(`Processing: ${categoryName}`)

      // ALWAYS create a NEW image - never reuse
      const timestamp = Date.now()
      const uniqueAltText = `Category image for ${categoryName} - ${timestamp}`
      
      const newImageResult = await client.query(`
        INSERT INTO images (url, alt_text, user_id)
        VALUES ($1, $2, NULL)
        RETURNING id
      `, [newImageUrl, uniqueAltText])
      
      const newImageId = newImageResult.rows[0].id
      console.log(`  ✅ Created NEW unique image: ${newImageId}`)

      // Update category with new image_id
      await client.query(`
        UPDATE categories
        SET image_id = $1
        WHERE id = $2
      `, [newImageId, category.id])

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
      console.log(`  ${row.name.padEnd(25)} | Image ID: ${row.image_id || 'NULL'} | URL: ${row.url || 'NONE'}`)
    }

    console.log('\n' + '='.repeat(70))
    console.log('✅ Complete! All category images replaced with NEW unique images\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

replaceCategoryImages()

