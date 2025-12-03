import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function testCategoryImagesQuery() {
  const supabase = createAdminClient()

  console.log('🔍 TESTING CATEGORY IMAGES QUERY\n')
  console.log('='.repeat(70))

  // Test the actual query used in getCategories
  const { data: categoriesData, error: categoriesError } = await supabase
    .from('categories')
    .select(`
      *,
      images!categories_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
    `)
    .order('name', { ascending: true })

  if (categoriesError) {
    console.error('❌ Query Error:', categoriesError)
    return
  }

  console.log(`✅ Found ${categoriesData?.length || 0} categories\n`)

  if (categoriesData) {
    for (const category of categoriesData) {
      const hasImage = category.image || category.images
      const imageUrl = category.image?.url || category.images?.url || (Array.isArray(category.images) ? category.images[0]?.url : null)
      
      console.log(`${category.name.padEnd(25)} | Has image: ${hasImage ? '✅ YES' : '❌ NO'} | URL: ${imageUrl || 'NONE'}`)
    }
  }

  console.log('\n' + '='.repeat(70))
}

testCategoryImagesQuery().catch(console.error)

