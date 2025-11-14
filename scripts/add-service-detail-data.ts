/**
 * Add missing service detail page data (packages, reviews, portfolio images)
 * Works in stages - removes completed stages after verification
 * 
 * Usage: npx tsx scripts/add-service-detail-data.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'
import { uploadImageFromUrl } from '../lib/cloudinary'
import { enterpriseSeedConfig } from './config/seed-config'
import {
  generatePackageName,
  generatePortfolioImageCount,
  generatePackageCount,
  generateReviewCount,
  generateRating,
  generateReviewAuthor,
  generateReviewLocation,
  generateReviewAuthorAvatar,
  generateDateString,
  getRandomNumber,
  getRandomItem,
  getRandomItems
} from './utils/data-generators'
import {
  generateReviewText,
  generateHostReply
} from './utils/realistic-reviews'
// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

// Image URLs for services (categorized) - from seed-enterprise.ts
const serviceImages: Record<string, string[]> = {
  photography: [
    'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1508197149814-0cc02e5e49fa?w=800&h=600&fit=crop'
  ],
  chefs: [
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&h=600&fit=crop'
  ],
  massage: [
    'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop'
  ],
  training: [
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop'
  ],
  makeup: [
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=600&fit=crop'
  ],
  'spa-treatments': [
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&h=600&fit=crop'
  ],
  catering: [
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop'
  ]
}

// Portfolio image URLs (categorized) - from seed-enterprise.ts
const portfolioImages: Record<string, string[]> = {
  photography: [
    'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1508197149814-0cc02e5e49fa?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1492562080023-4713cd94fd14?w=800&h=600&fit=crop'
  ],
  chefs: [
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1551218808-94e220e084d2?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&h=600&fit=crop'
  ],
  massage: [
    'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-158028165866-1d47b89a50b0?w=800&h=600&fit=crop'
  ],
  training: [
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&h=600&fit=crop'
  ],
  makeup: [
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=800&h=600&fit=crop'
  ],
  'spa-treatments': [
    'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-158028165866-1d47b89a50b0?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&h=600&fit=crop'
  ],
  catering: [
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800&h=600&fit=crop',
    'https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=800&h=600&fit=crop'
  ]
}

// Package name templates by category - from seed-enterprise.ts
const packageNameTemplates: Record<string, string[]> = {
  photography: [
    'Mini session', 'Standard session', 'Premium session', 'Full day session', 'Event coverage',
    'Portrait session', 'Family session', 'Wedding package', 'Elopement package', 'Commercial session'
  ],
  chefs: [
    'Basic meal', 'Standard meal', 'Premium meal', 'Gourmet experience', 'Tasting menu',
    'Private dinner', 'Cooking class', 'Catering package', 'Buffet service', 'Plated service'
  ],
  massage: [
    '30-minute massage', '60-minute massage', '90-minute massage', 'Deep tissue massage', 'Relaxation massage',
    'Sports massage', 'Prenatal massage', 'Couples massage', 'Hot stone massage', 'Aromatherapy massage'
  ],
  training: [
    'Single session', '5-session package', '10-session package', 'Monthly training', 'Personal training',
    'Group training', 'Strength training', 'Cardio training', 'Flexibility training', 'Sports conditioning'
  ],
  makeup: [
    'Basic makeup', 'Full makeup', 'Bridal makeup', 'Event makeup', 'Editorial makeup',
    'Airbrush makeup', 'Natural look', 'Glamour look', 'Special effects', 'Photography makeup'
  ],
  'spa-treatments': [
    'Facial treatment', 'Body treatment', 'Full spa day', 'Manicure & pedicure', 'Waxing service',
    'Aromatherapy', 'Hydrotherapy', 'Exfoliation', 'Anti-aging treatment', 'Detox treatment'
  ],
  catering: [
    'Appetizer service', 'Buffet service', 'Plated service', 'Cocktail service', 'Full catering',
    'Brunch catering', 'Holiday catering', 'Corporate catering', 'Wedding catering', 'Event catering'
  ]
}

/**
 * Generate service image URL
 */
function generateServiceImage(category: string): string {
  const images = serviceImages[category.toLowerCase()] || serviceImages.photography
  return getRandomItem(images)
}

/**
 * Generate portfolio images
 */
function generatePortfolioImages(category: string, count: number): string[] {
  const images = portfolioImages[category.toLowerCase()] || portfolioImages.photography
  return getRandomItems(images, count)
}

/**
 * Generate package name
 */
function generatePackageName(category: string): string {
  const templates = packageNameTemplates[category.toLowerCase()] || packageNameTemplates.photography
  return getRandomItem(templates)
}

// Image upload cache
const imageUploadCache = new Map<string, string>() // url -> image_id

/**
 * Process items in parallel with controlled concurrency
 */
async function processInParallel<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  concurrency: number = 20
): Promise<R[]> {
  const results: R[] = []
  
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency)
    const batchResults = await Promise.all(batch.map(processor))
    results.push(...batchResults)
  }
  
  return results
}

/**
 * Get or create image record for a URL
 */
async function getOrCreateImage(supabase: any, imageUrl: string): Promise<string | null> {
  if (!imageUrl) return null
  
  // Check cache first
  if (imageUploadCache.has(imageUrl)) {
    return imageUploadCache.get(imageUrl) || null
  }
  
  // Check if image already exists in database
  const { data: existingImage } = await supabase
    .from('images')
    .select('id, url')
    .eq('url', imageUrl)
    .single()
  
  if (existingImage) {
    imageUploadCache.set(imageUrl, existingImage.id)
    return existingImage.id
  }
  
  // If URL is already a Cloudinary URL, use it directly
  if (imageUrl.includes('cloudinary.com') || imageUrl.includes('res.cloudinary.com')) {
    const { data: newImage, error } = await supabase
      .from('images')
      .insert({
        url: imageUrl,
        alt_text: `Image from existing data`,
      })
      .select('id, url')
      .single()
    
    if (error || !newImage) {
      return null
    }
    
    imageUploadCache.set(imageUrl, newImage.id)
    return newImage.id
  }
  
  // Try to upload to Cloudinary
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
      return null
    }
    
    imageUploadCache.set(imageUrl, newImage.id)
    return newImage.id
  } catch (error: any) {
    // Fallback: create record with original URL
    const { data: fallbackImage } = await supabase
      .from('images')
      .insert({
        url: imageUrl,
        alt_text: `Image from existing data (upload failed)`,
      })
      .select('id, url')
      .single()
    
    if (fallbackImage) {
      imageUploadCache.set(imageUrl, fallbackImage.id)
      return fallbackImage.id
    }
    
    return null
  }
}

/**
 * STAGE 1: Add Packages for Services
 * Remove this stage once verified complete
 */
async function stage1_addPackages(supabase: any) {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 1: Adding Packages for Services')
  console.log('='.repeat(60))
  
  // Check how many services need packages
  const { count: servicesNeedingPackages } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .not('id', 'is', null)
  
  // Get services that already have packages
  const { data: servicesWithPackages } = await supabase
    .from('service_packages')
    .select('service_id')
  
  const servicesWithPackagesSet = new Set(servicesWithPackages?.map((p: any) => p.service_id) || [])
  
  // Get services that don't have packages (process in batches)
  let allServices: any[] = []
  let offset = 0
  const fetchBatchSize = 1000
  
  while (true) {
    const { data: batch, error } = await supabase
      .from('services')
      .select(`
        id,
        price,
        price_unit,
        category_id,
        categories(slug)
      `)
      .not('category_id', 'is', null)
      .range(offset, offset + fetchBatchSize - 1)
    
    if (error || !batch || batch.length === 0) {
      break
    }
    
    allServices = allServices.concat(batch)
    
    if (batch.length < fetchBatchSize) {
      break
    }
    
    offset += fetchBatchSize
  }
  
  if (allServices.length === 0) {
    console.log('⚠️  No services found')
    return { completed: false, added: 0 }
  }
  
  console.log(`   Fetched ${allServices.length} services from database`)
  
  // Filter to only services without packages
  const servicesToProcess = allServices.filter((s: any) => !servicesWithPackagesSet.has(s.id))
  
  if (servicesToProcess.length === 0) {
    console.log('✅ All services already have packages - STAGE 1 COMPLETE')
    console.log('💡 You can remove STAGE 1 from the script now')
    return { completed: true, added: 0 }
  }
  
  console.log(`\n📦 Found ${servicesToProcess.length} services needing packages`)
  console.log(`   Target: ${enterpriseSeedConfig.packages.servicesWithPackages}% of services should have packages`)
  
  // Filter services that should have packages
  const servicesToProcessFiltered = servicesToProcess.filter((service) => {
    return Math.random() * 100 <= enterpriseSeedConfig.packages.servicesWithPackages
  })
  
  console.log(`   Processing ${servicesToProcessFiltered.length} services in parallel (concurrency: 20)...\n`)
  
  let totalPackages = 0
  const allPackages: any[] = []
  const concurrency = 20
  let processedCount = 0
  
  // Process services in parallel batches
  for (let i = 0; i < servicesToProcessFiltered.length; i += concurrency) {
    const batch = servicesToProcessFiltered.slice(i, i + concurrency)
    
    const batchPromises = batch.map(async (service) => {
      const categorySlug = service.categories?.slug || 'photography'
      const packageCount = generatePackageCount()
      const basePrice = service.price || getRandomNumber(50, 500)
      const priceUnit = service.price_unit || 'person'
      
      const servicePackages: any[] = []
      
      for (let j = 0; j < packageCount; j++) {
        const name = generatePackageName(categorySlug)
        const priceMultiplier = 0.8 + (j * 0.2)
        const price = Math.round(basePrice * priceMultiplier)
        const durations = ['30 mins', '1 hr', '2 hrs', '3 hrs', '4 hrs', 'Full day']
        const duration = getRandomItem(durations)
        
        const descriptions = [
          `This ${name.toLowerCase()} includes comprehensive service with professional attention to detail.`,
          `Experience our ${name.toLowerCase()} with personalized service and exceptional quality.`,
          `Our ${name.toLowerCase()} provides everything you need for a memorable experience.`,
        ]
        
        // Get or create image
        const imageUrl = generateServiceImage(categorySlug)
        const imageId = await getOrCreateImage(supabase, imageUrl)
        
        servicePackages.push({
          service_id: service.id,
          name,
          price,
          price_unit: priceUnit,
          duration,
          description: getRandomItem(descriptions),
          image_id: imageId,
          image: imageId ? null : imageUrl // Fallback URL
        })
      }
      
      return servicePackages
    })
    
    const batchResults = await Promise.all(batchPromises)
    const flatPackages = batchResults.flat()
    allPackages.push(...flatPackages)
    totalPackages += flatPackages.length
    processedCount += batch.length
    
    // Progress update
    if (processedCount % 100 === 0 || processedCount === servicesToProcessFiltered.length) {
      console.log(`   📦 Processed ${processedCount}/${servicesToProcessFiltered.length} services, created ${totalPackages} packages so far...`)
    }
  }
  
  // Insert all packages in batches
  const insertBatchSize = 100
  console.log(`\n   Inserting ${allPackages.length} packages in batches of ${insertBatchSize}...`)
  
  for (let i = 0; i < allPackages.length; i += insertBatchSize) {
    const batch = allPackages.slice(i, i + insertBatchSize)
    const { error } = await supabase
      .from('service_packages')
      .insert(batch)
      .select()
    
    if (error) {
      console.error(`   ❌ Error creating packages batch:`, error.message)
    } else {
      console.log(`   ✅ Inserted batch of ${batch.length} packages (${Math.min(i + insertBatchSize, allPackages.length)}/${allPackages.length} total)`)
    }
  }
  
  console.log(`\n✅ STAGE 1 Complete: Added ${totalPackages} packages`)
  
  // Verify completion
  const { count: finalPackageCount } = await supabase
    .from('service_packages')
    .select('*', { count: 'exact', head: true })
  
  // Get unique service IDs with packages
  const { data: finalServicesWithPackages } = await supabase
    .from('service_packages')
    .select('service_id')
  
  const uniqueServicesWithPackages = new Set(finalServicesWithPackages?.map((p: any) => p.service_id) || [])
  
  console.log(`   Total packages in database: ${finalPackageCount || 0}`)
  console.log(`   Services with packages: ${uniqueServicesWithPackages.size}`)
  
  return { completed: false, added: totalPackages }
}

/**
 * STAGE 2: Add Reviews for Services
 * Remove this stage once verified complete
 */
async function stage2_addReviews(supabase: any) {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 2: Adding Reviews for Services')
  console.log('='.repeat(60))
  
  // Get existing users for reviews
  const { data: allUsers } = await supabase
    .from('users')
    .select('id, first_name, last_name')
    .order('created_at', { ascending: true })
    .limit(5000)
  
  if (!allUsers || allUsers.length === 0) {
    console.log('⚠️  No users available for reviews')
    return { completed: false, added: 0 }
  }
  
  // Get services that already have reviews
  const { data: servicesWithReviews } = await supabase
    .from('reviews')
    .select('service_id')
  
  const servicesWithReviewsSet = new Set(servicesWithReviews?.map((r: any) => r.service_id) || [])
  
  // Get services that don't have reviews (process in batches)
  let allServices: any[] = []
  let offset = 0
  const fetchBatchSize = 1000
  
  while (true) {
    const { data: batch, error } = await supabase
      .from('services')
      .select(`
        id,
        host_id,
        category_id,
        rating,
        review_count,
        hosts(name),
        categories(slug)
      `)
      .not('host_id', 'is', null)
      .not('category_id', 'is', null)
      .range(offset, offset + fetchBatchSize - 1)
    
    if (error || !batch || batch.length === 0) {
      break
    }
    
    allServices = allServices.concat(batch)
    
    if (batch.length < fetchBatchSize) {
      break
    }
    
    offset += fetchBatchSize
  }
  
  if (allServices.length === 0) {
    console.log('⚠️  No services found')
    return { completed: false, added: 0 }
  }
  
  console.log(`   Fetched ${allServices.length} services from database`)
  
  // Filter to only services without reviews
  const servicesToProcess = allServices.filter((s: any) => !servicesWithReviewsSet.has(s.id))
  
  if (servicesToProcess.length === 0) {
    console.log('✅ All services already have reviews - STAGE 2 COMPLETE')
    console.log('💡 You can remove STAGE 2 from the script now')
    return { completed: true, added: 0 }
  }
  
  console.log(`\n⭐ Found ${servicesToProcess.length} services needing reviews`)
  console.log(`   Target: ${enterpriseSeedConfig.reviews.servicesWithReviews}% of services should have reviews`)
  
  // Filter services that should have reviews
  const servicesToProcessFiltered = servicesToProcess.filter((service) => {
    return Math.random() * 100 <= enterpriseSeedConfig.reviews.servicesWithReviews
  })
  
  console.log(`   Processing ${servicesToProcessFiltered.length} services in parallel (concurrency: 20)...\n`)
  
  let totalReviews = 0
  const allReviews: any[] = []
  const concurrency = 20
  let processedCount = 0
  let globalReviewerIndex = 0
  
  // Process services in parallel batches
  for (let i = 0; i < servicesToProcessFiltered.length; i += concurrency) {
    const batch = servicesToProcessFiltered.slice(i, i + concurrency)
    
    const batchPromises = batch.map(async (service, batchIndex) => {
      const hostName = service.hosts?.name || 'Host'
      const categorySlug = service.categories?.slug || 'photography'
      const serviceRating = service.rating || generateRating()
      const reviewCount = service.review_count || generateReviewCount(serviceRating)
      
      const serviceReviews: any[] = []
      
      // Use a local reviewer index based on position in batch
      const startReviewerIndex = globalReviewerIndex + (batchIndex * 100)
      
      for (let j = 0; j < reviewCount; j++) {
        // Get user for this review
        const reviewerIndex = startReviewerIndex + j
        const userId = allUsers[reviewerIndex % allUsers.length].id
        
        const user = allUsers.find((u: any) => u.id === userId)
        const author = user ? `${user.first_name} ${user.last_name}` : generateReviewAuthor()
        
        // Generate rating close to service rating (must be integer 1-5)
        const baseRating = serviceRating || 4.5
        const variance = (Math.random() - 0.5) * 1.5
        const reviewRating = Math.max(1, Math.min(5, Math.round(baseRating + variance)))
        
        const authorAvatarUrl = generateReviewAuthorAvatar()
        const authorAvatarImageId = await getOrCreateImage(supabase, authorAvatarUrl)
        const authorLocation = generateReviewLocation()
        const date = generateDateString(getRandomNumber(0, 24))
        const text = generateReviewText(reviewRating, hostName, categorySlug)
        
        const reviewData: any = {
          service_id: service.id,
          author,
          user_id: userId,
          author_avatar_image_id: authorAvatarImageId,
          author_avatar: authorAvatarImageId ? null : authorAvatarUrl,
          author_location: authorLocation,
          rating: reviewRating,
          date,
          text,
          host_reply: null
        }
        
        // 7% of reviews get a host reply
        if (Math.random() < 0.07) {
          reviewData.host_reply = generateHostReply(reviewRating, author)
        }
        
        serviceReviews.push(reviewData)
      }
      
      return serviceReviews
    })
    
    const batchResults = await Promise.all(batchPromises)
    const flatReviews = batchResults.flat()
    allReviews.push(...flatReviews)
    totalReviews += flatReviews.length
    globalReviewerIndex += flatReviews.length
    processedCount += batch.length
    
    // Progress update
    if (processedCount % 100 === 0 || processedCount === servicesToProcessFiltered.length) {
      console.log(`   ⭐ Processed ${processedCount}/${servicesToProcessFiltered.length} services, created ${totalReviews} reviews so far...`)
    }
  }
  
  // Insert all reviews in batches
  const insertBatchSize = 100
  console.log(`\n   Inserting ${allReviews.length} reviews in batches of ${insertBatchSize}...`)
  
  for (let i = 0; i < allReviews.length; i += insertBatchSize) {
    const batch = allReviews.slice(i, i + insertBatchSize)
    const { error } = await supabase
      .from('reviews')
      .insert(batch)
      .select()
    
    if (error) {
      console.error(`   ❌ Error creating reviews batch:`, error.message)
    } else {
      console.log(`   ✅ Inserted batch of ${batch.length} reviews (${Math.min(i + insertBatchSize, allReviews.length)}/${allReviews.length} total)`)
    }
  }
  
  console.log(`\n✅ STAGE 2 Complete: Added ${totalReviews} reviews`)
  
  // Verify completion
  const { count: finalReviewCount } = await supabase
    .from('reviews')
    .select('*', { count: 'exact', head: true })
  
  console.log(`   Total reviews in database: ${finalReviewCount || 0}`)
  
  return { completed: false, added: totalReviews }
}

/**
 * STAGE 3: Add Portfolio Images for Services
 * Remove this stage once verified complete
 */
async function stage3_addPortfolioImages(supabase: any) {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 3: Adding Portfolio Images for Services')
  console.log('='.repeat(60))
  
  // Get all existing portfolio images to avoid duplicates
  const { data: existingPortfolioImages } = await supabase
    .from('service_portfolio_images')
    .select('service_id, image_id')
  
  // Create a Set of "service_id:image_id" strings for quick lookup
  const existingPortfolioSet = new Set(
    existingPortfolioImages?.map((p: any) => `${p.service_id}:${p.image_id}`) || []
  )
  
  // Get services that already have portfolio images (for filtering)
  const servicesWithPortfolioSet = new Set(
    existingPortfolioImages?.map((p: any) => p.service_id) || []
  )
  
  // Get services that don't have portfolio images (process in batches)
  let allServices: any[] = []
  let offset = 0
  const fetchBatchSize = 1000
  
  while (true) {
    const { data: batch, error } = await supabase
      .from('services')
      .select(`
        id,
        category_id,
        categories(slug)
      `)
      .not('category_id', 'is', null)
      .range(offset, offset + fetchBatchSize - 1)
    
    if (error || !batch || batch.length === 0) {
      break
    }
    
    allServices = allServices.concat(batch)
    
    if (batch.length < fetchBatchSize) {
      break
    }
    
    offset += fetchBatchSize
  }
  
  if (allServices.length === 0) {
    console.log('⚠️  No services found')
    return { completed: false, added: 0 }
  }
  
  console.log(`   Fetched ${allServices.length} services from database`)
  
  // Filter to only services without portfolio images
  const servicesToProcess = allServices.filter((s: any) => !servicesWithPortfolioSet.has(s.id))
  
  if (servicesToProcess.length === 0) {
    console.log('✅ All services already have portfolio images - STAGE 3 COMPLETE')
    console.log('💡 You can remove STAGE 3 from the script now')
    return { completed: true, added: 0 }
  }
  
  console.log(`\n🖼️  Found ${servicesToProcess.length} services needing portfolio images`)
  console.log(`   Target: ${enterpriseSeedConfig.portfolio.servicesWithPortfolio}% of services should have portfolio`)
  
  // Filter services that should have portfolio
  const servicesToProcessFiltered = servicesToProcess.filter((service) => {
    return Math.random() * 100 <= enterpriseSeedConfig.portfolio.servicesWithPortfolio
  })
  
  console.log(`   Processing ${servicesToProcessFiltered.length} services in parallel (concurrency: 20)...\n`)
  
  let totalPortfolioImages = 0
  const allPortfolioImages: any[] = []
  const concurrency = 20
  let processedCount = 0
  
  // Process services in parallel batches
  for (let i = 0; i < servicesToProcessFiltered.length; i += concurrency) {
    const batch = servicesToProcessFiltered.slice(i, i + concurrency)
    
    const batchPromises = batch.map(async (service) => {
      const categorySlug = service.categories?.slug || 'photography'
      const portfolioImageCount = generatePortfolioImageCount()
      const portfolioImageUrls = generatePortfolioImages(categorySlug, portfolioImageCount)
      
      const servicePortfolioImages: any[] = []
      
      for (let j = 0; j < portfolioImageUrls.length; j++) {
        const imageUrl = portfolioImageUrls[j]
        const imageId = await getOrCreateImage(supabase, imageUrl)
        
        if (imageId) {
          // Check if this service_id + image_id combination already exists
          const portfolioKey = `${service.id}:${imageId}`
          if (existingPortfolioSet.has(portfolioKey)) {
            // Skip this duplicate
            continue
          }
          
          servicePortfolioImages.push({
            service_id: service.id,
            image_id: imageId,
            display_order: j
          })
          
          // Add to existing set to avoid duplicates within the same batch
          existingPortfolioSet.add(portfolioKey)
        }
      }
      
      return servicePortfolioImages
    })
    
    const batchResults = await Promise.all(batchPromises)
    const flatPortfolioImages = batchResults.flat()
    allPortfolioImages.push(...flatPortfolioImages)
    totalPortfolioImages += flatPortfolioImages.length
    processedCount += batch.length
    
    // Progress update
    if (processedCount % 100 === 0 || processedCount === servicesToProcessFiltered.length) {
      console.log(`   🖼️  Processed ${processedCount}/${servicesToProcessFiltered.length} services, created ${totalPortfolioImages} portfolio images so far...`)
    }
  }
  
  // Insert all portfolio images in batches
  const insertBatchSize = 100
  console.log(`\n   Inserting ${allPortfolioImages.length} portfolio images in batches of ${insertBatchSize}...`)
  
  for (let i = 0; i < allPortfolioImages.length; i += insertBatchSize) {
    const batch = allPortfolioImages.slice(i, i + insertBatchSize)
    const { error } = await supabase
      .from('service_portfolio_images')
      .insert(batch)
      .select()
    
    if (error) {
      console.error(`   ❌ Error creating portfolio images batch:`, error.message)
    } else {
      console.log(`   ✅ Inserted batch of ${batch.length} portfolio images (${Math.min(i + insertBatchSize, allPortfolioImages.length)}/${allPortfolioImages.length} total)`)
    }
  }
  
  console.log(`\n✅ STAGE 3 Complete: Added ${totalPortfolioImages} portfolio images`)
  
  // Verify completion
  const { count: finalPortfolioCount } = await supabase
    .from('service_portfolio_images')
    .select('*', { count: 'exact', head: true })
  
  console.log(`   Total portfolio images in database: ${finalPortfolioCount || 0}`)
  
  return { completed: false, added: totalPortfolioImages }
}

/**
 * Main function
 */
async function addServiceDetailData() {
  const supabase = createAdminClient()
  
  console.log('🚀 Starting to add service detail page data...\n')
  console.log('='.repeat(60))
  console.log('This script works in stages.')
  console.log('After each stage is verified complete, remove it from the script.')
  console.log('='.repeat(60))
  
  try {
    // STAGE 1: Add Packages
    const stage1Result = await stage1_addPackages(supabase)
    if (stage1Result.completed) {
      console.log('\n💡 STAGE 1 is complete - you can remove it from the script')
    }
    
    // STAGE 2: Add Reviews
    const stage2Result = await stage2_addReviews(supabase)
    if (stage2Result.completed) {
      console.log('\n💡 STAGE 2 is complete - you can remove it from the script')
    }
    
    // STAGE 3: Add Portfolio Images
    const stage3Result = await stage3_addPortfolioImages(supabase)
    if (stage3Result.completed) {
      console.log('\n💡 STAGE 3 is complete - you can remove it from the script')
    }
    
    // Final summary
    console.log('\n' + '='.repeat(60))
    console.log('✅ PROCESSING COMPLETE')
    console.log('='.repeat(60))
    console.log(`📦 Packages added: ${stage1Result.added}`)
    console.log(`⭐ Reviews added: ${stage2Result.added}`)
    console.log(`🖼️  Portfolio images added: ${stage3Result.added}`)
    console.log('\n')
    
  } catch (error: any) {
    console.error('\n❌ Error adding service detail data:')
    console.error(error.message)
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Run the script
addServiceDetailData()

