import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function verifyCategoryImages() {
  const supabase = createAdminClient()

  console.log('='.repeat(70))
  console.log('🔍 VERIFYING CATEGORY IMAGES FOR DISPLAY\n')

  // Fetch categories with images using the same query as getCategories
  const { data: categoriesData, error: categoriesError } = await supabase
    .from('categories')
    .select(`
      *,
      images!categories_image_id_fkey(id, url, alt_text)
    `)
    .order('name', { ascending: true })

  if (categoriesError) {
    console.error('❌ Error fetching categories:', categoriesError)
    process.exit(1)
  }

  if (!categoriesData || categoriesData.length === 0) {
    console.log('⚠️  No categories found')
    process.exit(0)
  }

  console.log(`Found ${categoriesData.length} categories\n`)

  let allHaveImages = true
  const imageUrls = new Set<string>()

  for (const category of categoriesData) {
    const image = Array.isArray(category.images) ? category.images[0] : category.images
    const imageUrl = image?.url || null
    const imageId = image?.id || category.image_id || null

    if (!imageUrl || !imageId) {
      console.log(`❌ ${category.name.padEnd(25)} | NO IMAGE`)
      allHaveImages = false
    } else {
      if (imageUrls.has(imageUrl)) {
        console.log(`⚠️  ${category.name.padEnd(25)} | Image REUSED: ${imageUrl.substring(0, 50)}...`)
        allHaveImages = false
      } else {
        imageUrls.add(imageUrl)
        console.log(`✅ ${category.name.padEnd(25)} | Image ID: ${imageId} | URL: ${imageUrl.substring(0, 60)}...`)
      }
    }
  }

  console.log('\n' + '='.repeat(70))
  if (allHaveImages && imageUrls.size === categoriesData.length) {
    console.log('✅ SUCCESS: All categories have unique images and are ready for display!')
    console.log(`   Total categories: ${categoriesData.length}`)
    console.log(`   Unique images: ${imageUrls.size}`)
  } else {
    console.log('❌ ISSUES DETECTED:')
    if (!allHaveImages) {
      console.log('   - Some categories are missing images')
    }
    if (imageUrls.size !== categoriesData.length) {
      console.log('   - Some images are being reused')
    }
  }
  console.log('='.repeat(70))
}

verifyCategoryImages().catch(console.error)

