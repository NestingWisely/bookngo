import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function debugServiceImageQuery() {
  const supabase = createAdminClient()

  console.log('🔍 Debugging service image query...\n')
  console.log('='.repeat(70))

  // Get a sample service
  const { data: sampleService } = await supabase
    .from('services')
    .select('id, title, image_id, image')
    .not('image_id', 'is', null)
    .limit(1)
    .single()

  if (!sampleService) {
    console.log('❌ No service found')
    return
  }

  console.log(`\n📋 Sample Service:`)
  console.log(`   ID: ${sampleService.id}`)
  console.log(`   Title: ${sampleService.title}`)
  console.log(`   image_id: ${sampleService.image_id}`)
  console.log(`   image (legacy): ${sampleService.image?.substring(0, 50) || 'null'}...`)

  // Try the actual query used in getServicesPaginated
  const { data: serviceWithJoin, error } = await supabase
    .from('services')
    .select(`
      *,
      images!services_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
      categories!services_category_id_fkey(*),
      users!services_user_id_fkey(id, first_name, last_name, email, phone, location, avatar_url, created_at, updated_at)
    `)
    .eq('id', sampleService.id)
    .single()

  if (error) {
    console.error('\n❌ Query error:', error)
    return
  }

  console.log(`\n📊 Query Result:`)
  console.log(`   Has images: ${!!serviceWithJoin?.images}`)
  console.log(`   images type: ${Array.isArray(serviceWithJoin?.images) ? 'array' : typeof serviceWithJoin?.images}`)
  console.log(`   images length: ${Array.isArray(serviceWithJoin?.images) ? serviceWithJoin.images.length : 'N/A'}`)
  
  if (serviceWithJoin?.images) {
    if (Array.isArray(serviceWithJoin.images)) {
      if (serviceWithJoin.images.length > 0) {
        console.log(`   First image URL: ${serviceWithJoin.images[0]?.url?.substring(0, 50) || 'null'}...`)
      } else {
        console.log(`   ⚠️  images is an empty array []`)
      }
    } else {
      console.log(`   Image URL: ${serviceWithJoin.images?.url?.substring(0, 50) || 'null'}...`)
    }
  } else {
    console.log(`   ⚠️  No images property in result`)
  }

  // Check if image exists in images table
  if (sampleService.image_id) {
    const { data: imageRecord } = await supabase
      .from('images')
      .select('id, url')
      .eq('id', sampleService.image_id)
      .single()

    if (imageRecord) {
      console.log(`\n✅ Image record found in images table:`)
      console.log(`   URL: ${imageRecord.url.substring(0, 50)}...`)
    } else {
      console.log(`\n❌ Image record NOT found in images table for image_id: ${sampleService.image_id}`)
    }
  }
}

debugServiceImageQuery().catch(console.error)

