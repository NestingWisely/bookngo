import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function migrateServiceImages() {
  const supabase = createAdminClient()

  console.log('🔄 Migrating service images to image_id...\n')
  console.log('='.repeat(70))

  // Get all services that need migration
  const { data: servicesToMigrate } = await supabase
    .from('services')
    .select('id, title, image')
    .is('image_id', null)
    .not('image', 'is', null)

  if (!servicesToMigrate || servicesToMigrate.length === 0) {
    console.log('✅ No services need migration')
    return
  }

  console.log(`📋 Found ${servicesToMigrate.length} services to migrate\n`)

  let migrated = 0
  let created = 0
  let errors = 0

  for (const service of servicesToMigrate) {
    try {
      // Check if image already exists in images table
      const { data: existingImage } = await supabase
        .from('images')
        .select('id')
        .eq('url', service.image)
        .single()

      let imageId: string

      if (existingImage) {
        imageId = existingImage.id
      } else {
        // Create new image record
        const { data: newImage, error: createError } = await supabase
          .from('images')
          .insert({
            url: service.image,
            alt_text: `Service image for ${service.title}`,
          })
          .select('id')
          .single()

        if (createError || !newImage) {
          console.error(`❌ Failed to create image for ${service.title}:`, createError)
          errors++
          continue
        }

        imageId = newImage.id
        created++
      }

      // Update service with image_id
      const { error: updateError } = await supabase
        .from('services')
        .update({ image_id: imageId })
        .eq('id', service.id)

      if (updateError) {
        console.error(`❌ Failed to update ${service.title}:`, updateError)
        errors++
        continue
      }

      migrated++
      if (migrated % 100 === 0) {
        console.log(`   Progress: ${migrated}/${servicesToMigrate.length} migrated...`)
      }
    } catch (error: any) {
      console.error(`❌ Error processing ${service.title}:`, error.message)
      errors++
    }
  }

  console.log('\n' + '='.repeat(70))
  console.log('📊 Migration Results:')
  console.log(`   ✅ Migrated: ${migrated}`)
  console.log(`   🆕 Created images: ${created}`)
  console.log(`   ❌ Errors: ${errors}`)
  console.log('='.repeat(70))
}

migrateServiceImages().catch(console.error)

