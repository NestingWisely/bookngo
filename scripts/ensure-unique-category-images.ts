import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function ensureUniqueCategoryImages() {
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
    console.log('🔍 ENSURING UNIQUE CATEGORY IMAGES\n')

    // Check for image reuse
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
      console.log('⚠️  Found categories sharing images:\n')
      
      for (const row of reuseCheck.rows) {
        console.log(`  Image ID: ${row.image_id}`)
        console.log(`  Used by ${row.usage_count} categories: ${row.category_names.join(', ')}`)
        console.log('')
        
        // Create new unique images for each category (except the first one)
        const categories = row.category_names
        for (let i = 1; i < categories.length; i++) {
          const categoryName = categories[i]
          
          // Get the existing image URL
          const imageData = await client.query(`
            SELECT url, alt_text FROM images WHERE id = $1
          `, [row.image_id])
          
          if (imageData.rows.length > 0) {
            const { url, alt_text } = imageData.rows[0]
            
            // Create a new image with the same URL but unique ID
            const newImageResult = await client.query(`
              INSERT INTO images (url, alt_text, user_id)
              VALUES ($1, $2 || ' (copy for ' || $3 || ')', NULL)
              RETURNING id
            `, [url, alt_text || '', categoryName])
            
            const newImageId = newImageResult.rows[0].id
            
            // Update the category to use the new image
            await client.query(`
              UPDATE categories
              SET image_id = $1
              WHERE name = $2
            `, [newImageId, categoryName])
            
            console.log(`  ✅ Created new image ${newImageId} for category: ${categoryName}`)
          }
        }
        console.log('')
      }
      
      console.log('✅ All categories now have unique images!\n')
    } else {
      console.log('✅ All categories already have unique images - no action needed\n')
    }

    // Final verification
    const finalCheck = await client.query(`
      SELECT 
        c.image_id,
        COUNT(*) as usage_count
      FROM categories c
      WHERE c.image_id IS NOT NULL
      GROUP BY c.image_id
      HAVING COUNT(*) > 1
    `)

    if (finalCheck.rows.length === 0) {
      console.log('✅ Verification passed: No image reuse detected\n')
    } else {
      console.log('⚠️  Warning: Some images are still being reused\n')
    }

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

ensureUniqueCategoryImages()

