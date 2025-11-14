/**
 * Migrate existing data to use image_id references
 * Takes existing services/hosts with image URLs and creates image records
 * Updates them to use image_id instead of URLs
 * 
 * Usage: npx tsx scripts/migrate-existing-data-to-image-ids.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'
import { uploadImageFromUrl } from '../lib/cloudinary'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

// Cache for image URLs we've already processed
const imageUrlCache = new Map<string, string>() // url -> image_id

/**
 * Get or create image record for a URL
 */
async function getOrCreateImage(supabase: any, imageUrl: string): Promise<string | null> {
  if (!imageUrl) return null
  
  // Check cache first
  if (imageUrlCache.has(imageUrl)) {
    return imageUrlCache.get(imageUrl) || null
  }
  
  // Check if image already exists in database
  const { data: existingImage } = await supabase
    .from('images')
    .select('id, url')
    .eq('url', imageUrl)
    .single()
  
  if (existingImage) {
    imageUrlCache.set(imageUrl, existingImage.id)
    return existingImage.id
  }
  
  // If URL is already a Cloudinary URL, use it directly
  if (imageUrl.includes('cloudinary.com') || imageUrl.includes('res.cloudinary.com')) {
    // Create image record with existing Cloudinary URL
    const { data: newImage, error } = await supabase
      .from('images')
      .insert({
        url: imageUrl,
        alt_text: `Image from existing data`,
      })
      .select('id, url')
      .single()
    
    if (error || !newImage) {
      console.error(`Failed to create image record: ${imageUrl.substring(0, 50)}...`, error?.message)
      return null
    }
    
    imageUrlCache.set(imageUrl, newImage.id)
    return newImage.id
  }
  
  // For non-Cloudinary URLs, try to upload to Cloudinary
  try {
    const cloudinaryResult = await uploadImageFromUrl(imageUrl, 'bookngo', 'bookngo_upload')
    
    const { data: newImage, error } = await supabase
      .from('images')
      .insert({
        url: cloudinaryResult.secure_url,
        alt_text: `Image from ${imageUrl.substring(0, 100)}`,
        width: cloudinaryResult.width || null,
        height: cloudinaryResult.height || null,
      })
      .select('id, url')
      .single()
    
    if (error || !newImage) {
      console.error(`Failed to create image record after upload: ${imageUrl.substring(0, 50)}...`, error?.message)
      return null
    }
    
    imageUrlCache.set(imageUrl, newImage.id)
    return newImage.id
  } catch (error: any) {
    console.error(`Error uploading image: ${imageUrl.substring(0, 50)}...`, error?.message)
    // Still create a record with the original URL as fallback
    const { data: fallbackImage, error: fallbackError } = await supabase
      .from('images')
      .insert({
        url: imageUrl,
        alt_text: `Image from existing data (upload failed)`,
      })
      .select('id, url')
      .single()
    
    if (fallbackImage) {
      imageUrlCache.set(imageUrl, fallbackImage.id)
      return fallbackImage.id
    }
    
    return null
  }
}

async function migrateExistingData() {
  const supabase = createAdminClient()
  
  console.log('🚀 Starting migration of existing data to image_id format...\n')
  console.log('='.repeat(60))
  
  try {
    // Step 1: Migrate services (process all in batches)
    console.log('\n📦 Step 1: Migrating services...')
    
    let totalMigrated = 0
    let offset = 0
    const batchSize = 1000
    
    while (true) {
      const { data: services, error: servicesError } = await supabase
        .from('services')
        .select('id, image, image_id')
        .not('image', 'is', null)
        .is('image_id', null)
        .range(offset, offset + batchSize - 1)
      
      if (servicesError) {
        console.error('Error fetching services:', servicesError.message)
        break
      }
      
      if (!services || services.length === 0) {
        break // No more services to migrate
      }
      
      console.log(`   Processing batch: ${offset + 1} to ${offset + services.length} (${services.length} services)`)
      
      let migrated = 0
      for (const service of services) {
        if (!service.image) continue
        
        const imageId = await getOrCreateImage(supabase, service.image)
        
        if (imageId) {
          const { error: updateError } = await supabase
            .from('services')
            .update({ image_id: imageId })
            .eq('id', service.id)
          
          if (updateError) {
            console.error(`Failed to update service ${service.id}:`, updateError.message)
          } else {
            migrated++
            totalMigrated++
          }
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      
      console.log(`   ✅ Migrated ${migrated} services in this batch (${totalMigrated} total)`)
      
      if (services.length < batchSize) {
        break // Last batch
      }
      
      offset += batchSize
    }
    
    if (totalMigrated === 0) {
      console.log('✅ No services need migration (all already have image_id or no image URL)')
    } else {
      console.log(`\n   ✅ Total migrated: ${totalMigrated} services`)
    }
    
    // Step 2: Migrate hosts (process all in batches)
    console.log('\n👤 Step 2: Migrating hosts...')
    
    let totalHostsMigrated = 0
    let hostOffset = 0
    
    while (true) {
      const { data: hosts, error: hostsError } = await supabase
        .from('hosts')
        .select('id, avatar, avatar_image_id')
        .not('avatar', 'is', null)
        .is('avatar_image_id', null)
        .range(hostOffset, hostOffset + batchSize - 1)
      
      if (hostsError) {
        console.error('Error fetching hosts:', hostsError.message)
        break
      }
      
      if (!hosts || hosts.length === 0) {
        break // No more hosts to migrate
      }
      
      console.log(`   Processing batch: ${hostOffset + 1} to ${hostOffset + hosts.length} (${hosts.length} hosts)`)
      
      let migrated = 0
      for (const host of hosts) {
        if (!host.avatar) continue
        
        const imageId = await getOrCreateImage(supabase, host.avatar)
        
        if (imageId) {
          const { error: updateError } = await supabase
            .from('hosts')
            .update({ avatar_image_id: imageId })
            .eq('id', host.id)
          
          if (updateError) {
            console.error(`Failed to update host ${host.id}:`, updateError.message)
          } else {
            migrated++
            totalHostsMigrated++
          }
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      
      console.log(`   ✅ Migrated ${migrated} hosts in this batch (${totalHostsMigrated} total)`)
      
      if (hosts.length < batchSize) {
        break // Last batch
      }
      
      hostOffset += batchSize
    }
    
    if (totalHostsMigrated === 0) {
      console.log('✅ No hosts need migration (all already have avatar_image_id or no avatar URL)')
    } else {
      console.log(`\n   ✅ Total migrated: ${totalHostsMigrated} hosts`)
    }
    
    // Step 3: Migrate service packages
    console.log('\n📦 Step 3: Migrating service packages...')
    const { data: packages, error: packagesError } = await supabase
      .from('service_packages')
      .select('id, image, image_id')
      .not('image', 'is', null)
      .is('image_id', null)
      .limit(1000)
    
    if (packagesError) {
      console.error('Error fetching packages:', packagesError.message)
      return
    }
    
    if (!packages || packages.length === 0) {
      console.log('✅ No packages need migration')
    } else {
      console.log(`   Found ${packages.length} packages to migrate`)
      
      let migrated = 0
      for (const pkg of packages) {
        if (!pkg.image) continue
        
        const imageId = await getOrCreateImage(supabase, pkg.image)
        
        if (imageId) {
          const { error: updateError } = await supabase
            .from('service_packages')
            .update({ image_id: imageId })
            .eq('id', pkg.id)
          
          if (updateError) {
            console.error(`Failed to update package ${pkg.id}:`, updateError.message)
          } else {
            migrated++
          }
        }
        
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      
      console.log(`   ✅ Migrated ${migrated} packages`)
    }
    
    // Final summary
    console.log('\n' + '='.repeat(60))
    console.log('✅ Migration completed!')
    console.log('='.repeat(60))
    
    // Check final counts
    const { count: servicesWithImageId } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .not('image_id', 'is', null)
    
    const { count: hostsWithAvatarId } = await supabase
      .from('hosts')
      .select('*', { count: 'exact', head: true })
      .not('avatar_image_id', 'is', null)
    
    const { count: totalImages } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
    
    console.log(`\n📊 Final Status:`)
    console.log(`   Services with image_id: ${servicesWithImageId || 0}`)
    console.log(`   Hosts with avatar_image_id: ${hostsWithAvatarId || 0}`)
    console.log(`   Total images in database: ${totalImages || 0}`)
    console.log('\n')
    
  } catch (error: any) {
    console.error('\n❌ Migration failed:')
    console.error(error.message)
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Run the migration
migrateExistingData()

