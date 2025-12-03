import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkAndFixServiceImages() {
  const supabase = createAdminClient()

  console.log('🔍 Checking service images...\n')
  console.log('='.repeat(70))

  // Check how many services have image_id
  const { count: withImageId } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .not('image_id', 'is', null)

  // Check how many services have image (legacy column)
  const { data: servicesWithImage } = await supabase
    .from('services')
    .select('id, image_id, image')
    .not('image', 'is', null)
    .limit(10)

  console.log(`\n📊 Statistics:`)
  console.log(`   Services with image_id: ${withImageId || 0}`)
  console.log(`   Services with image URL (legacy): ${servicesWithImage?.length || 0}`)

  // Get a sample of services without image_id
  const { data: servicesWithoutImageId } = await supabase
    .from('services')
    .select('id, title, image_id, image')
    .is('image_id', null)
    .not('image', 'is', null)
    .limit(5)

  console.log(`\n📋 Sample services without image_id (but with image URL):`)
  if (servicesWithoutImageId && servicesWithoutImageId.length > 0) {
    servicesWithoutImageId.forEach((s, i) => {
      console.log(`   ${i + 1}. ${s.title} - image: ${s.image?.substring(0, 50)}...`)
    })
  } else {
    console.log('   None found')
  }

  // Check if we need to migrate
  const { count: needMigration } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .is('image_id', null)
    .not('image', 'is', null)

  if (needMigration && needMigration > 0) {
    console.log(`\n⚠️  Found ${needMigration} services that need image_id migration`)
    console.log('   Run the migration script to fix this.')
  } else {
    console.log(`\n✅ All services with image URLs have image_id set`)
  }

  // Check if services have valid image_id references
  const { data: sampleServices } = await supabase
    .from('services')
    .select('id, title, image_id')
    .not('image_id', 'is', null)
    .limit(5)

  if (sampleServices && sampleServices.length > 0) {
    console.log(`\n🔗 Checking image_id references...`)
    for (const service of sampleServices) {
      const { data: image } = await supabase
        .from('images')
        .select('id, url')
        .eq('id', service.image_id)
        .single()

      if (image) {
        console.log(`   ✅ ${service.title}: image_id valid (${image.url.substring(0, 50)}...)`)
      } else {
        console.log(`   ❌ ${service.title}: image_id references non-existent image`)
      }
    }
  }
}

checkAndFixServiceImages().catch(console.error)

