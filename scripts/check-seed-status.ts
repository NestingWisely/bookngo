/**
 * Check seed data status - verify all seed items are complete
 * 
 * Usage: npx tsx scripts/check-seed-status.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'
import { enterpriseSeedConfig } from './config/seed-config'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkSeedStatus() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔍 Checking seed data status...\n')
    console.log('='.repeat(60))
    
    // Check images
    console.log('\n📸 IMAGES:')
    const { count: imageCount, error: imageError } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
    
    if (imageError) {
      console.error(`   ❌ Error: ${imageError.message}`)
    } else {
      console.log(`   Total images: ${imageCount || 0}`)
      
      // Check images with metadata
      const { count: imagesWithMetadata } = await supabase
        .from('images')
        .select('*', { count: 'exact', head: true })
        .not('width', 'is', null)
        .not('height', 'is', null)
      
      console.log(`   Images with metadata: ${imagesWithMetadata || 0}`)
      
      // Check for invalid URLs
      const { data: allImages } = await supabase
        .from('images')
        .select('id, url')
        .limit(100) // Sample check
      
      if (allImages) {
        let invalidUrls = 0
        for (const img of allImages) {
          try {
            new URL(img.url)
          } catch {
            invalidUrls++
          }
        }
        if (invalidUrls > 0) {
          console.log(`   ⚠️  Found ${invalidUrls} invalid URLs (sample of 100)`)
        } else {
          console.log(`   ✅ All image URLs are valid (sample of 100)`)
        }
      }
    }
    
    // Check services
    console.log('\n🛎️  SERVICES:')
    const { count: serviceCount, error: serviceError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    if (serviceError) {
      console.error(`   ❌ Error: ${serviceError.message}`)
    } else {
      console.log(`   Total services: ${serviceCount || 0}`)
      console.log(`   Expected: ${enterpriseSeedConfig.totalServices}`)
      
      if (serviceCount && serviceCount >= enterpriseSeedConfig.totalServices) {
        console.log(`   ✅ Service count meets or exceeds target`)
      } else {
        console.log(`   ⚠️  Service count is below target`)
      }
      
      // Check services with images
      const { count: servicesWithImages } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .not('image_id', 'is', null)
      
      console.log(`   Services with image_id: ${servicesWithImages || 0}/${serviceCount || 0}`)
      
      // Check services with hosts
      const { count: servicesWithHosts } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .not('host_id', 'is', null)
      
      console.log(`   Services with hosts: ${servicesWithHosts || 0}/${serviceCount || 0}`)
    }
    
    // Check hosts
    console.log('\n👤 HOSTS:')
    const { count: hostCount, error: hostError } = await supabase
      .from('hosts')
      .select('*', { count: 'exact', head: true })
    
    if (hostError) {
      console.error(`   ❌ Error: ${hostError.message}`)
    } else {
      console.log(`   Total hosts: ${hostCount || 0}`)
      console.log(`   Expected: ${enterpriseSeedConfig.hosts.total}`)
      
      // Check hosts with avatars
      const { count: hostsWithAvatars } = await supabase
        .from('hosts')
        .select('*', { count: 'exact', head: true })
        .not('avatar_image_id', 'is', null)
      
      console.log(`   Hosts with avatar_image_id: ${hostsWithAvatars || 0}/${hostCount || 0}`)
    }
    
    // Check packages
    console.log('\n📦 PACKAGES:')
    const { count: packageCount, error: packageError } = await supabase
      .from('service_packages')
      .select('*', { count: 'exact', head: true })
    
    if (packageError) {
      console.error(`   ❌ Error: ${packageError.message}`)
    } else {
      console.log(`   Total packages: ${packageCount || 0}`)
      
      // Check packages with images
      const { count: packagesWithImages } = await supabase
        .from('service_packages')
        .select('*', { count: 'exact', head: true })
        .not('image_id', 'is', null)
      
      console.log(`   Packages with image_id: ${packagesWithImages || 0}/${packageCount || 0}`)
    }
    
    // Check reviews
    console.log('\n⭐ REVIEWS:')
    const { count: reviewCount, error: reviewError } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    if (reviewError) {
      console.error(`   ❌ Error: ${reviewError.message}`)
    } else {
      console.log(`   Total reviews: ${reviewCount || 0}`)
      
      // Check reviews with users
      const { count: reviewsWithUsers } = await supabase
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .not('user_id', 'is', null)
      
      console.log(`   Reviews with user_id: ${reviewsWithUsers || 0}/${reviewCount || 0}`)
      
      // Check reviews with avatars
      const { count: reviewsWithAvatars } = await supabase
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .not('author_avatar_image_id', 'is', null)
      
      console.log(`   Reviews with author_avatar_image_id: ${reviewsWithAvatars || 0}/${reviewCount || 0}`)
    }
    
    // Check qualifications
    console.log('\n🎓 QUALIFICATIONS:')
    const { count: qualCount, error: qualError } = await supabase
      .from('qualifications')
      .select('*', { count: 'exact', head: true })
    
    if (qualError) {
      console.error(`   ❌ Error: ${qualError.message}`)
    } else {
      console.log(`   Total qualifications: ${qualCount || 0}`)
    }
    
    // Check portfolio images
    console.log('\n🖼️  PORTFOLIO IMAGES:')
    const { count: portfolioCount, error: portfolioError } = await supabase
      .from('service_portfolio_images')
      .select('*', { count: 'exact', head: true })
    
    if (portfolioError) {
      console.error(`   ❌ Error: ${portfolioError.message}`)
    } else {
      console.log(`   Total portfolio images: ${portfolioCount || 0}`)
    }
    
    // Check categories
    console.log('\n📁 CATEGORIES:')
    const { count: categoryCount, error: categoryError } = await supabase
      .from('categories')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'available')
    
    if (categoryError) {
      console.error(`   ❌ Error: ${categoryError.message}`)
    } else {
      console.log(`   Available categories: ${categoryCount || 0}`)
    }
    
    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('📊 SEED STATUS SUMMARY:')
    console.log('='.repeat(60))
    
    const allChecks = [
      { name: 'Images', count: imageCount || 0, expected: 'N/A' },
      { name: 'Services', count: serviceCount || 0, expected: enterpriseSeedConfig.totalServices },
      { name: 'Hosts', count: hostCount || 0, expected: enterpriseSeedConfig.hosts.total },
      { name: 'Packages', count: packageCount || 0, expected: 'N/A' },
      { name: 'Reviews', count: reviewCount || 0, expected: 'N/A' },
      { name: 'Qualifications', count: qualCount || 0, expected: 'N/A' },
      { name: 'Portfolio Images', count: portfolioCount || 0, expected: 'N/A' },
    ]
    
    let allComplete = true
    for (const check of allChecks) {
      if (check.expected !== 'N/A' && typeof check.expected === 'number') {
        if (check.count < check.expected) {
          allComplete = false
          console.log(`   ⚠️  ${check.name}: ${check.count}/${check.expected} (incomplete)`)
        } else {
          console.log(`   ✅ ${check.name}: ${check.count}/${check.expected} (complete)`)
        }
      } else {
        if (check.count > 0) {
          console.log(`   ✅ ${check.name}: ${check.count} (present)`)
        } else {
          console.log(`   ⚠️  ${check.name}: ${check.count} (missing)`)
          allComplete = false
        }
      }
    }
    
    if (allComplete) {
      console.log('\n✅ All seed data appears to be complete!')
    } else {
      console.log('\n⚠️  Some seed data may be incomplete. Consider running: npm run seed-enterprise')
    }
    
    console.log('='.repeat(60) + '\n')
    
  } catch (error: any) {
    console.error('\n❌ Error checking seed status:')
    console.error(error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    process.exit(1)
  }
}

// Run the check
checkSeedStatus()

