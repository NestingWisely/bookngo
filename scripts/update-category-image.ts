/**
 * Script to update a single category image
 * 
 * Usage:
 *   npx tsx scripts/update-category-image.ts <category-name-or-id> <image-url>
 * 
 * Examples:
 *   npx tsx scripts/update-category-image.ts Photography https://example.com/image.jpg
 *   npx tsx scripts/update-category-image.ts abc123-def456 https://example.com/image.jpg
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function updateCategoryImage(categoryIdentifier: string, imageUrl: string) {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD in .env.local')
    process.exit(1)
  }

  if (!categoryIdentifier || !imageUrl) {
    console.error('❌ Usage: npx tsx scripts/update-category-image.ts <category-name-or-id> <image-url>')
    console.error('   Example: npx tsx scripts/update-category-image.ts Photography https://example.com/image.jpg')
    process.exit(1)
  }

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    // Find category by name or ID
    const categoryResult = await client.query(`
      SELECT id, name, slug, image_id
      FROM categories
      WHERE name = $1 OR id::text = $1 OR slug = $1
      LIMIT 1
    `, [categoryIdentifier])

    if (categoryResult.rows.length === 0) {
      console.error(`❌ Category not found: ${categoryIdentifier}`)
      console.error('   Try using the exact category name, slug, or ID')
      await client.end()
      process.exit(1)
    }

    const category = categoryResult.rows[0]
    console.log(`📋 Found category: ${category.name} (${category.slug})`)
    console.log(`   Current image_id: ${category.image_id || 'NULL'}\n`)

    // Create new image record
    const timestamp = Date.now()
    const altText = `Category image for ${category.name} - ${timestamp}`
    
    const imageResult = await client.query(`
      INSERT INTO images (url, alt_text, user_id)
      VALUES ($1, $2, NULL)
      RETURNING id, url
    `, [imageUrl, altText])

    const newImage = imageResult.rows[0]
    console.log(`✅ Created new image:`)
    console.log(`   Image ID: ${newImage.id}`)
    console.log(`   URL: ${newImage.url}\n`)

    // Update category with new image_id
    await client.query(`
      UPDATE categories
      SET image_id = $1
      WHERE id = $2
    `, [newImage.id, category.id])

    console.log(`✅ Updated category "${category.name}" with new image`)
    console.log(`   Category ID: ${category.id}`)
    console.log(`   New Image ID: ${newImage.id}\n`)

    // Verify the update
    const verifyResult = await client.query(`
      SELECT 
        c.name,
        c.image_id,
        i.url
      FROM categories c
      LEFT JOIN images i ON c.image_id = i.id
      WHERE c.id = $1
    `, [category.id])

    const updated = verifyResult.rows[0]
    console.log('📋 Verification:')
    console.log(`   Category: ${updated.name}`)
    console.log(`   Image ID: ${updated.image_id}`)
    console.log(`   Image URL: ${updated.url}\n`)

    console.log('✅ Category image updated successfully!')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

// Get command line arguments
const args = process.argv.slice(2)
if (args.length < 2) {
  console.error('❌ Missing arguments')
  console.error('Usage: npx tsx scripts/update-category-image.ts <category-name-or-id> <image-url>')
  console.error('Example: npx tsx scripts/update-category-image.ts Photography https://example.com/image.jpg')
  process.exit(1)
}

updateCategoryImage(args[0], args[1])

