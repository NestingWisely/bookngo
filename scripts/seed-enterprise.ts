/**
 * Enterprise-grade service seeding script
 * Creates 3000+ realistic services with hosts, packages, reviews, and qualifications
 * 
 * Usage: npx tsx scripts/seed-enterprise.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'
import { uploadImageFromUrl } from '../lib/cloudinary'
import { createAuthUser, createAuthUsersBatch } from '../lib/supabase/auth-helpers'
import { enterpriseSeedConfig, calculateServiceCounts } from './config/seed-config'
import {
  generateHostName,
  generateServiceName,
  generateLocation,
  generateServiceAreas,
  generateAvatarUrl,
  generateReviewAuthor,
  generateReviewLocation,
  generateReviewAuthorAvatar,
  generateDateString,
  generateRating,
  generateReviewCount,
  generateAvailability,
  generateCancellationPolicyType,
  generatePackageCount,
  generatePortfolioImageCount,
  generateQualificationCount,
  getRandomNumber,
  getRandomItem,
  getRandomItems
} from './utils/data-generators'
import {
  generateFullDescription,
  generateShortDescription,
  getSpecialty
} from './utils/realistic-descriptions'
import {
  generateReviewText,
  generateHostReply
} from './utils/realistic-reviews'
import {
  parseCustomerName,
  generateCustomerEmail
} from './utils/data-generators'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

// Image upload cache to avoid re-uploading the same image
const imageUploadCache = new Map<string, string>()
let imageUploadCount = 0
let imageUploadCacheHits = 0

// Store user and image mappings across stages
const userMap = new Map<string, string>() // email -> user_id (auth.users.id)
const imageMap = new Map<string, string>() // cloudinary_url -> image_id
const hostUserMap = new Map<string, string>() // host_id -> user_id
const reviewerUserMap = new Map<string, string>() // reviewer_name -> user_id

/**
 * Upload image to Cloudinary and store in images table
 * Uses cache to avoid re-uploading the same image
 * Returns image_id (UUID) if stored in DB, or Cloudinary URL as fallback
 */
async function uploadImageToCloudinary(imageUrl: string, supabase?: any): Promise<string | null> {
  try {
    // Check cache first
    if (imageUploadCache.has(imageUrl)) {
      imageUploadCacheHits++
      return imageUploadCache.get(imageUrl) || null
    }

    imageUploadCount++
    if (enterpriseSeedConfig.enableProgress && imageUploadCount % 50 === 0) {
      console.log(`  📤 Uploaded ${imageUploadCount} images to Cloudinary (${imageUploadCacheHits} cache hits)...`)
    }

    // Upload to Cloudinary
    const cloudinaryResult = await uploadImageFromUrl(imageUrl, 'bookngo', 'bookngo_upload')
    
    // Store in images table using admin client
    if (supabase) {
      // Check if image already exists by URL
      const { data: existingImage } = await supabase
        .from('images')
        .select('id, url')
        .eq('url', cloudinaryResult.secure_url)
        .single()
      
      if (existingImage) {
        // Cache the result
        imageUploadCache.set(imageUrl, existingImage.url)
        imageMap.set(existingImage.url, existingImage.id)
        return existingImage.id // Return image_id
      }
      
      // Create new image in database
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
        // Log error but continue - we still have the Cloudinary URL
        if (error?.code !== '23505') { // Ignore duplicate key errors
          console.error(`Failed to store image in database: ${imageUrl.substring(0, 50)}...`, error?.message || error)
        }
        // Still return Cloudinary URL even if DB insert fails (for backward compatibility)
        imageUploadCache.set(imageUrl, cloudinaryResult.secure_url)
        return cloudinaryResult.secure_url
      }
      
      // Cache the result
      imageUploadCache.set(imageUrl, newImage.url)
      imageMap.set(newImage.url, newImage.id)
      return newImage.id // Return image_id
    } else {
      // If no supabase client provided, just return Cloudinary URL
      imageUploadCache.set(imageUrl, cloudinaryResult.secure_url)
      return cloudinaryResult.secure_url
    }
  } catch (error: any) {
    // Log error but don't throw - fallback to original URL
    console.error(`Error uploading image to Cloudinary: ${imageUrl.substring(0, 50)}...`, error?.message || error)
    // Fallback to original URL if upload fails
    return imageUrl
  }
}

/**
 * Upload multiple images to Cloudinary in batch
 */
async function uploadImagesToCloudinary(imageUrls: string[], supabase?: any): Promise<string[]> {
  const uploadedUrls: string[] = []
  
  for (const url of imageUrls) {
    const cloudinaryUrl = await uploadImageToCloudinary(url, supabase)
    if (cloudinaryUrl) {
      uploadedUrls.push(cloudinaryUrl)
    }
    // Add small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  
  return uploadedUrls
}

// Image URLs for services (categorized)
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

// Portfolio image URLs (categorized)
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

// Package name templates by category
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

// Qualification templates
const qualificationTemplates: Record<string, {
  experience: string[]
  highlight: string[]
  education: string[]
}> = {
  photography: {
    experience: [
      '{years} years of photography experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Professional photographer with {years} years of experience',
      '{years} years capturing {specialty}'
    ],
    highlight: [
      'Photographed in over {count} countries',
      'Featured in {publications}',
      'Award-winning photographer',
      'Published in {publications}',
      'Worked with {count}+ clients'
    ],
    education: [
      'Studied photography for {years} years',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  chefs: {
    experience: [
      '{years} years of culinary experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Professional chef with {years} years of experience',
      '{years} years creating {specialty}'
    ],
    highlight: [
      'Worked in {count} restaurants',
      'Featured in {publications}',
      'Award-winning chef',
      'Published cookbook author',
      'Catered {count}+ events'
    ],
    education: [
      'Culinary school graduate',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  massage: {
    experience: [
      '{years} years of massage therapy experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Licensed therapist with {years} years of experience',
      '{years} years providing {specialty}'
    ],
    highlight: [
      'Treated {count}+ clients',
      'Certified in {count} techniques',
      'Award-winning therapist',
      'Featured in {publications}',
      'Worked with {count}+ clients'
    ],
    education: [
      'Licensed massage therapist',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  training: {
    experience: [
      '{years} years of fitness training experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Certified trainer with {years} years of experience',
      '{years} years training in {specialty}'
    ],
    highlight: [
      'Trained {count}+ clients',
      'Certified in {count} disciplines',
      'Award-winning trainer',
      'Featured in {publications}',
      'Helped {count}+ clients achieve their goals'
    ],
    education: [
      'Certified personal trainer',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  makeup: {
    experience: [
      '{years} years of makeup artistry experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Professional makeup artist with {years} years of experience',
      '{years} years creating {specialty}'
    ],
    highlight: [
      'Worked on {count}+ projects',
      'Featured in {publications}',
      'Award-winning makeup artist',
      'Published in {publications}',
      'Worked with {count}+ clients'
    ],
    education: [
      'Certified makeup artist',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  'spa-treatments': {
    experience: [
      '{years} years of spa therapy experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Licensed esthetician with {years} years of experience',
      '{years} years providing {specialty}'
    ],
    highlight: [
      'Treated {count}+ clients',
      'Certified in {count} treatments',
      'Award-winning esthetician',
      'Featured in {publications}',
      'Worked with {count}+ clients'
    ],
    education: [
      'Licensed esthetician',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  },
  catering: {
    experience: [
      '{years} years of catering experience',
      'Over {years} years in {specialty}',
      '{years} years specializing in {specialty}',
      'Professional caterer with {years} years of experience',
      '{years} years providing {specialty}'
    ],
    highlight: [
      'Catered {count}+ events',
      'Featured in {publications}',
      'Award-winning caterer',
      'Published in {publications}',
      'Worked with {count}+ clients'
    ],
    education: [
      'Certified caterer',
      'Certified in {specialty}',
      'Trained in {specialty}',
      'Graduate of {institution}',
      'Continuing education in {specialty}'
    ]
  }
}

/**
 * Generate host role based on category
 */
function generateHostRole(category: string): string {
  const roles: Record<string, string[]> = {
    photography: ['Photographer', 'Professional Photographer', 'Event Photographer', 'Portrait Photographer'],
    chefs: ['Private Chef', 'Professional Chef', 'Culinary Expert', 'Chef'],
    massage: ['Massage Therapist', 'Licensed Therapist', 'Therapeutic Massage Therapist'],
    training: ['Personal Trainer', 'Fitness Coach', 'Certified Trainer', 'Fitness Expert'],
    makeup: ['Makeup Artist', 'Professional Makeup Artist', 'Beauty Expert', 'Makeup Specialist'],
    'spa-treatments': ['Esthetician', 'Spa Therapist', 'Wellness Expert', 'Spa Specialist'],
    catering: ['Caterer', 'Professional Caterer', 'Culinary Caterer', 'Event Caterer']
  }
  return getRandomItem(roles[category.toLowerCase()] || roles.photography)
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

/**
 * Generate qualification
 */
function generateQualification(
  category: string,
  hostName: string,
  type: 'experience' | 'highlight' | 'education',
  years: number,
  specialty: string
): { title: string; description: string; icon: string; type: string } {
  const templates = qualificationTemplates[category.toLowerCase()] || qualificationTemplates.photography
  const template = getRandomItem(templates[type])
  const count = getRandomNumber(10, 100)
  const publications = getRandomItem(['local publications', 'national magazines', 'industry publications'])
  const institution = getRandomItem(['local university', 'professional school', 'certification program'])
  
  const title = template
    .replace(/{years}/g, years.toString())
    .replace(/{specialty}/g, specialty)
    .replace(/{count}/g, count.toString())
    .replace(/{publications}/g, publications)
    .replace(/{institution}/g, institution)
  
  const descriptions: Record<string, string[]> = {
    experience: [
      `I have ${years} years of experience in ${specialty}, helping clients achieve their goals.`,
      `With ${years} years of experience, I specialize in ${specialty} and have worked with hundreds of clients.`,
      `I bring ${years} years of expertise in ${specialty} to every project.`,
      `My ${years} years of experience in ${specialty} allows me to deliver exceptional results.`,
      `I have honed my skills in ${specialty} over ${years} years of practice.`
    ],
    highlight: [
      `I have worked with over ${count} clients and have been featured in ${publications}.`,
      `My work has been recognized in ${publications} and I have served ${count}+ clients.`,
      `I have been featured in ${publications} and have worked on ${count}+ projects.`,
      `I have received awards for my work and have served ${count}+ clients.`,
      `My work has been published in ${publications} and I have worked with ${count}+ clients.`
    ],
    education: [
      `I have studied ${specialty} at ${institution} and continue to learn and grow.`,
      `I am certified in ${specialty} and have received training from ${institution}.`,
      `I have completed training in ${specialty} at ${institution}.`,
      `I am a graduate of ${institution} and specialize in ${specialty}.`,
      `I have received education and certification in ${specialty} from ${institution}.`
    ]
  }
  
  const description = getRandomItem(descriptions[type])
  
  const icons: Record<string, string> = {
    experience: 'briefcase',
    highlight: 'award',
    education: 'book'
  }
  
  return {
    title,
    description,
    icon: icons[type],
    type
  }
}

/**
 * Generate package data
 */
async function generatePackageData(
  serviceId: string,
  category: string,
  basePrice: number,
  priceUnit: string,
  index: number,
  supabase?: any
): Promise<any> {
  const name = generatePackageName(category)
  const priceMultiplier = 0.8 + (index * 0.2) // Packages increase in price
  const price = Math.round(basePrice * priceMultiplier)
  const durations = ['30 mins', '1 hr', '2 hrs', '3 hrs', '4 hrs', 'Full day']
  const duration = getRandomItem(durations)
  
  const descriptions = [
    `This ${name.toLowerCase()} includes comprehensive service with professional attention to detail.`,
    `Experience our ${name.toLowerCase()} with personalized service and exceptional quality.`,
    `Our ${name.toLowerCase()} provides everything you need for a memorable experience.`,
    `The ${name.toLowerCase()} includes all essential services and personalized attention.`,
    `Choose our ${name.toLowerCase()} for a complete, professional experience.`
  ]
  
  // Upload package image to Cloudinary and get image_id
  const imageUrl = generateServiceImage(category)
  const imageIdOrUrl = await uploadImageToCloudinary(imageUrl, supabase)
  const imageId = imageIdOrUrl && imageIdOrUrl.length === 36 ? imageIdOrUrl : null // Only if it's a UUID
  
  return {
    service_id: serviceId,
    name,
    price,
    price_unit: priceUnit,
    duration,
    description: getRandomItem(descriptions),
    image_id: imageId, // Use image_id if available
    image: imageIdOrUrl && imageIdOrUrl.length !== 36 ? imageIdOrUrl : imageUrl // Fallback URL for backward compatibility
  }
}

/**
 * Generate review data
 * Now uses user_id and author_avatar_image_id
 */
async function generateReviewData(
  serviceId: string,
  hostName: string,
  category: string,
  rating: number,
  userId: string | undefined,
  supabase?: any
): Promise<any> {
  const author = generateReviewAuthor()
  const authorAvatarUrl = generateReviewAuthorAvatar()
  const authorLocation = generateReviewLocation()
  const date = generateDateString(getRandomNumber(0, 24)) // Reviews from last 24 months
  const text = generateReviewText(rating, hostName, category)
  
  // Upload author avatar to Cloudinary and get image_id
  const authorAvatarIdOrUrl = await uploadImageToCloudinary(authorAvatarUrl, supabase)
  const authorAvatarImageId = authorAvatarIdOrUrl && authorAvatarIdOrUrl.length === 36 ? authorAvatarIdOrUrl : null
  
  return {
    service_id: serviceId,
    author,
    user_id: userId || null, // Link to users table
    author_avatar_image_id: authorAvatarImageId, // Link to images table
    author_avatar: authorAvatarIdOrUrl && authorAvatarIdOrUrl.length !== 36 ? authorAvatarIdOrUrl : authorAvatarUrl, // Fallback URL for backward compatibility
    author_location: authorLocation,
    rating,
    date,
    text,
    host_reply: null, // Will be set by caller for 7% of reviews
    customer_id: null // Deprecated - use user_id instead
  }
}

/**
 * STAGE 4: Create hosts in batch
 * Now uses avatar_image_id instead of avatar URL
 * Uses existing users instead of creating new ones
 */
async function createHosts(supabase: any, count: number, categories: any[], authUserMap: Map<string, string>): Promise<any[]> {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 4: Creating hosts with avatar_image_id')
  console.log('='.repeat(60))
  console.log(`\n📦 Creating ${count} hosts...\n`)
  
  // Get existing users for hosts
  const { data: existingUsers } = await supabase
    .from('users')
    .select('id, email, first_name, last_name')
    .order('created_at', { ascending: true })
    .limit(count)
  
  if (!existingUsers || existingUsers.length < count) {
    console.warn(`⚠️  Warning: Only ${existingUsers?.length || 0} users available for ${count} hosts`)
  }
  
  const hosts: any[] = []
  const batchSize = 50
  let created = 0
  const userEmails = Array.from(authUserMap.keys())
  let userIndex = 0
  const hostMappings: Array<Array<{ index: number; user_id: string }>> = [] // Store batch index -> user_id mappings
  
  for (let i = 0; i < count; i += batchSize) {
    const batch = []
    const batchEnd = Math.min(i + batchSize, count)
    
    for (let j = i; j < batchEnd; j++) {
      // Use existing user for this host
      const existingUser = existingUsers?.[userIndex % (existingUsers.length || 1)]
      if (!existingUser) {
        console.warn(`⚠️  No more users available for host ${j + 1}`)
        break
      }
      
      const hostName = `${existingUser.first_name} ${existingUser.last_name}`
      const category = getRandomItem(categories)
      const role = generateHostRole(category.slug)
      const avatarUrl = generateAvatarUrl()
      const profileLink = `/users/profile/${hostName.toLowerCase().replace(/\s+/g, '-')}`
      
      // Upload avatar to Cloudinary and store in images table
      // Returns image_id (UUID) if successful, or URL as fallback
      const avatarImageId = await uploadImageToCloudinary(avatarUrl, supabase)
      
      // Store mapping before inserting (host index -> user_id)
      const hostMapping = {
        index: batch.length,
        user_id: existingUser.id
      }
      
      batch.push({
        name: hostName,
        avatar_image_id: avatarImageId && avatarImageId.length === 36 ? avatarImageId : null, // Only set if it's a UUID
        avatar: avatarImageId && avatarImageId.length !== 36 ? avatarImageId : null, // Keep URL for backward compatibility if not UUID
        role,
        profile_link: profileLink
      })
      
      // Store mapping for later
      if (!hostMappings[i]) {
        hostMappings[i] = []
      }
      hostMappings[i].push(hostMapping)
      
      userIndex++
      
      // Add small delay to avoid rate limiting
      if (j < batchEnd - 1) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }
    
    const { data, error } = await supabase
      .from('hosts')
      .insert(batch)
      .select('id, name')
    
    if (error) {
      console.error(`Error creating hosts batch ${i / batchSize + 1}:`, error.message)
    } else if (data) {
      hosts.push(...data)
      created += data.length
      
      // Store host_id -> user_id mapping after creation
      const batchMappings = hostMappings[i] || []
      for (let idx = 0; idx < data.length; idx++) {
        const host = data[idx]
        const mapping = batchMappings.find(m => m.index === idx)
        if (mapping && host.id) {
          hostUserMap.set(host.id, mapping.user_id)
        }
      }
      
      if (enterpriseSeedConfig.enableProgress) {
        console.log(`  ✅ Created ${created}/${count} hosts...`)
      }
    }
  }
  
  console.log(`\n✅ Stage 4 Complete: Created ${hosts.length} hosts\n`)
  return hosts
}

/**
 * STAGE 5: Create services for a category
 * Depends on: categories (exist), hosts (Stage 4), images (uploaded during creation)
 */
async function createServicesForCategory(
  supabase: any,
  category: any,
  serviceCount: number,
  hosts: any[],
  allHosts: any[]
): Promise<any[]> {
  console.log(`\n📦 Creating ${serviceCount} services for ${category.name} (Stage 5)...\n`)
  const services: any[] = []
  const batchSize = enterpriseSeedConfig.batchSize
  let created = 0
  
  // Distribute hosts for this category
  const categoryHosts = getRandomItems(hosts, Math.min(serviceCount, hosts.length))
  let hostIndex = 0
  const portfolioImageIdsMap: Record<number, string[][]> = {} // batch index -> array of portfolio image ID arrays
  
  for (let i = 0; i < serviceCount; i += batchSize) {
    const batch: any[] = []
    const batchEnd = Math.min(i + batchSize, serviceCount)
    const batchIndex = Math.floor(i / batchSize)
    portfolioImageIdsMap[batchIndex] = []
    
    for (let j = i; j < batchEnd; j++) {
      // Select host (some hosts have multiple services)
      const host = categoryHosts[hostIndex % categoryHosts.length]
      hostIndex++
      
      const hostName = host.name
      const location = generateLocation()
      const serviceAreas = generateServiceAreas()
      const years = getRandomNumber(5, 25)
      const specialty = getSpecialty(category.slug)
      const serviceName = generateServiceName(category.name, hostName)
      const fullDescription = generateFullDescription(category.name, hostName, location, years)
      const shortDescription = generateShortDescription(category.name, location, years)
      const imageUrl = generateServiceImage(category.slug)
      const price = getRandomNumber(category.priceRange.min, category.priceRange.max)
      const priceUnit = getRandomItem(category.priceUnits)
      const rating = Math.random() < 0.1 ? null : generateRating() // 10% have no rating
      const reviewCount = rating ? generateReviewCount(rating) : 0
      const availability = generateAvailability()
      const cancellationPolicyType = generateCancellationPolicyType()
      const portfolioImageCount = Math.random() < 0.05 ? 0 : generatePortfolioImageCount() // 5% have no portfolio
      const portfolioImageUrls = portfolioImageCount > 0 ? generatePortfolioImages(category.slug, portfolioImageCount) : []
      
      // Upload service image to Cloudinary and get image_id
      const imageIdOrUrl = await uploadImageToCloudinary(imageUrl, supabase)
      const imageId = imageIdOrUrl && imageIdOrUrl.length === 36 ? imageIdOrUrl : null // Only if it's a UUID
      
      // Upload portfolio images to Cloudinary and get image_ids
      const portfolioImageIds: string[] = []
      if (portfolioImageUrls.length > 0) {
        for (const portfolioUrl of portfolioImageUrls) {
          const portfolioImageIdOrUrl = await uploadImageToCloudinary(portfolioUrl, supabase)
          if (portfolioImageIdOrUrl && portfolioImageIdOrUrl.length === 36) {
            portfolioImageIds.push(portfolioImageIdOrUrl)
          }
        }
      }
      
      const serviceData: any = {
        title: serviceName,
        description: shortDescription,
        full_description: fullDescription,
        short_description: shortDescription,
        image_id: imageId, // Use image_id if available
        image: imageIdOrUrl && imageIdOrUrl.length !== 36 ? imageIdOrUrl : imageUrl, // Fallback URL for backward compatibility
        price,
        price_unit: priceUnit,
        rating,
        review_count: reviewCount,
        location: `${location}, MD`,
        category_id: category.id,
        host_id: host.id,
        service_type: `${specialty} in ${location}`,
        service_location: getRandomItem(['Provided at your location', 'At your home', 'At my studio', 'On location']),
        availability,
        cancellation_policy_type: cancellationPolicyType,
        cancellation_policy_description: getCancellationPolicyDescription(cancellationPolicyType),
        cancellation_policy_days_before: cancellationPolicyType === 'free' ? 1 : getRandomNumber(3, 14),
        guest_requirements_min_age: getRandomItem([null, 2, 5, 10, 18, 21]),
        guest_requirements_max_guests: getRandomItem([null, 5, 10, 20, 50, 100]),
        guest_requirements_description: getRandomItem([
          null,
          'Guests ages 2 and up can attend.',
          'All ages welcome.',
          'Adults only.',
          'Children must be accompanied by adults.'
        ]),
        accessibility_description: getRandomItem([
          'Message your host for details.',
          'Wheelchair accessible.',
          'Not wheelchair accessible.',
          'Accessible with assistance.'
        ]),
        accessibility_learn_more_link: '/help/article/2166',
        location_service_areas: JSON.stringify(serviceAreas),
        location_can_come_to_you: Math.random() < 0.8, // 80% can come to you
        location_can_come_to_me: Math.random() < 0.6, // 60% can come to me
        location_address: `${location}, Maryland`,
        location_city: location,
        location_state: 'Maryland',
        location_zip_code: getRandomItem(['21201', '21401', '21044', '21043', '21042', '21202']),
        portfolio_images: portfolioImageIds.length > 0 ? JSON.stringify(portfolioImageIds) : null // Keep for backward compatibility
      }
      
      // Store service data
      batch.push(serviceData)
      // Store portfolio image IDs for this service in the batch
      portfolioImageIdsMap[batchIndex].push(portfolioImageIds)
    }
    
    // Insert services
    const { data, error } = await supabase
      .from('services')
      .insert(batch)
      .select('id, title, host_id')
    
    if (error) {
      console.error(`Error creating services batch ${batchIndex + 1}:`, error.message)
    } else if (data) {
      services.push(...data)
      created += data.length
      
      // Store portfolio images in service_portfolio_images table
      const batchPortfolioImages = portfolioImageIdsMap[batchIndex] || []
      for (let idx = 0; idx < data.length; idx++) {
        const service = data[idx]
        const portfolioImageIds = batchPortfolioImages[idx] || []
        
        if (portfolioImageIds.length > 0) {
          const portfolioImagesToInsert = portfolioImageIds.map((imageId: string, order: number) => ({
            service_id: service.id,
            image_id: imageId,
            display_order: order
          }))
          
          const { error: portfolioError } = await supabase
            .from('service_portfolio_images')
            .insert(portfolioImagesToInsert)
          
          if (portfolioError) {
            console.error(`Error creating portfolio images for service ${service.id}:`, portfolioError.message)
          }
        }
      }
      
      if (enterpriseSeedConfig.enableProgress) {
        console.log(`  ✅ Created ${created}/${serviceCount} services for ${category.name}...`)
      }
    }
  }
  
  console.log(`\n✅ Created ${services.length} services for ${category.name}\n`)
  return services
}

/**
 * Get cancellation policy description
 */
function getCancellationPolicyDescription(type: string): string {
  const descriptions: Record<string, string> = {
    free: 'Free cancellation · Up to 1 day before start time',
    moderate: 'Moderate cancellation · Up to 3 days before start time',
    strict: 'Strict cancellation · Up to 7 days before start time',
    custom: 'Custom cancellation policy · Contact host for details'
  }
  return descriptions[type] || descriptions.free
}

/**
 * STAGE 7: Create packages for services
 * Depends on: services (Stage 5), images (uploaded during creation)
 */
async function createPackagesForServices(
  supabase: any,
  services: any[],
  categoryConfigMap: Map<string, any>,
  config: any
): Promise<number> {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 7: Creating packages for services')
  console.log('='.repeat(60))
  console.log(`\n📦 Creating packages for services...\n`)
  let totalPackages = 0
  const batchSize = 100
  const packages: any[] = []
  let created = 0
  
  // Group services by category
  const servicesByCategory = new Map<string, any[]>()
  for (const service of services) {
    // We need to fetch category_id for each service
    // For now, we'll use the first category config
    const categorySlug = 'photography' // Default, will be improved
    if (!servicesByCategory.has(categorySlug)) {
      servicesByCategory.set(categorySlug, [])
    }
    servicesByCategory.get(categorySlug)!.push(service)
  }
  
  // Fetch actual category_id for services
  const serviceIds = services.map(s => s.id)
  const { data: servicesWithCategories } = await supabase
    .from('services')
    .select('id, category_id, price, price_unit')
    .in('id', serviceIds)
  
  const serviceMap = new Map(servicesWithCategories?.map((s: any) => [s.id, s]) || [])
  
  // Get categories
  const { data: categories } = await supabase
    .from('categories')
    .select('id, slug')
  
  const categoryMap = new Map(categories?.map((c: any) => [c.id, c]) || [])
  
  for (const service of services) {
    const serviceData = serviceMap.get(service.id)
    if (!serviceData) continue
    
    const category = categoryMap.get(serviceData.category_id)
    if (!category) continue
    
    const categoryConfig = categoryConfigMap.get(category.slug)
    if (!categoryConfig) continue
    
    // Check if service should have packages
    if (Math.random() * 100 > config.packages.servicesWithPackages) {
      continue
    }
    
    const packageCount = generatePackageCount()
    const basePrice = serviceData.price || getRandomNumber(categoryConfig.priceRange.min, categoryConfig.priceRange.max)
    const priceUnit = serviceData.price_unit || getRandomItem(categoryConfig.priceUnits)
    
    for (let i = 0; i < packageCount; i++) {
      const packageData = await generatePackageData(service.id, category.slug, basePrice, priceUnit, i, supabase)
      packages.push(packageData)
      totalPackages++
      
      // Add small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Insert in batches
      if (packages.length >= batchSize) {
        const { error } = await supabase
          .from('service_packages')
          .insert(packages)
          .select()
        
        if (error) {
          console.error(`Error creating packages batch:`, error.message)
        } else {
          created += packages.length
          if (enterpriseSeedConfig.enableProgress && created % 500 === 0) {
            console.log(`  ✅ Created ${created} packages...`)
          }
        }
        
        packages.length = 0 // Clear array
      }
    }
  }
  
  // Insert remaining packages
  if (packages.length > 0) {
    const { error } = await supabase
      .from('service_packages')
      .insert(packages)
      .select()
    
    if (error) {
      console.error(`Error creating final packages batch:`, error.message)
    } else {
      created += packages.length
    }
  }
  
  console.log(`\n✅ Stage 7 Complete: Created ${totalPackages} packages\n`)
  return totalPackages
}

/**
 * Create customers from review authors
 */
async function createCustomersFromReviews(
  supabase: any,
  reviewAuthors: string[]
): Promise<Map<string, string>> {
  console.log(`\n📦 Creating customers from review authors...\n`)
  
  // Get unique author names
  const uniqueAuthors = Array.from(new Set(reviewAuthors))
  const customerMap = new Map<string, string>() // author name -> customer_id
  const existingEmails = new Set<string>()
  const batchSize = 100
  const customers: any[] = []
  let created = 0
  
  // Fetch existing customers to avoid duplicates
  const { data: existingCustomers } = await supabase
    .from('customers')
    .select('id, first_name, last_name, email')
  
  // Map existing customers by email
  const existingCustomersByEmail = new Map<string, string>()
  if (existingCustomers) {
    for (const customer of existingCustomers) {
      existingCustomersByEmail.set(customer.email.toLowerCase(), customer.id)
      existingEmails.add(customer.email.toLowerCase())
      // Map by full name as well
      const fullName = `${customer.first_name} ${customer.last_name}`
      customerMap.set(fullName, customer.id)
    }
  }
  
  // Create a map to track email to author name for proper mapping after batch insert
  const emailToAuthorName = new Map<string, string>()
  
  for (const authorName of uniqueAuthors) {
    // Skip if customer already exists
    if (customerMap.has(authorName)) {
      continue
    }
    
    // Parse customer name
    const { firstName, lastName } = parseCustomerName(authorName)
    const fullName = `${firstName} ${lastName}`
    
    // Check if customer already exists by full name
    if (customerMap.has(fullName)) {
      customerMap.set(authorName, customerMap.get(fullName)!)
      continue
    }
    
    // Generate email
    const email = generateCustomerEmail(firstName, lastName, existingEmails)
    
    // Check if email already exists
    if (existingCustomersByEmail.has(email.toLowerCase())) {
      const existingCustomerId = existingCustomersByEmail.get(email.toLowerCase())!
      customerMap.set(authorName, existingCustomerId)
      customerMap.set(fullName, existingCustomerId)
      continue
    }
    
    // Map email to author name for later lookup (email is unique, so we can use it as key)
    emailToAuthorName.set(email.toLowerCase(), authorName)
    
    // Create customer data
    const customerData = {
      first_name: firstName,
      last_name: lastName,
      email: email,
      avatar: generateReviewAuthorAvatar(),
      location: generateReviewLocation(),
      phone: null
    }
    
    customers.push(customerData)
    existingEmails.add(email.toLowerCase())
    
    // Insert in batches
    if (customers.length >= batchSize) {
      const { data, error } = await supabase
        .from('customers')
        .insert(customers)
        .select('id, first_name, last_name, email')
      
      if (error) {
        console.error(`Error creating customers batch:`, error.message)
      } else if (data) {
        // Map customers by email (which is unique and matches our author name mapping)
        for (const customer of data) {
          const emailKey = customer.email.toLowerCase()
          const authorNameForEmail = emailToAuthorName.get(emailKey)
          const fullName = `${customer.first_name} ${customer.last_name}`
          
          // Map by full name
          customerMap.set(fullName, customer.id)
          
          // Map by original author name if we have it
          if (authorNameForEmail) {
            customerMap.set(authorNameForEmail, customer.id)
          }
          
          // Update existing customers map
          existingCustomersByEmail.set(emailKey, customer.id)
        }
        created += data.length
        if (enterpriseSeedConfig.enableProgress && created % 500 === 0) {
          console.log(`  ✅ Created ${created} customers...`)
        }
      }
      
      customers.length = 0 // Clear array
      emailToAuthorName.clear() // Clear email mapping for this batch
    }
  }
  
  // Insert remaining customers
  if (customers.length > 0) {
    const { data, error } = await supabase
      .from('customers')
      .insert(customers)
      .select('id, first_name, last_name, email')
    
    if (error) {
      console.error(`Error creating final customers batch:`, error.message)
    } else if (data) {
      // Map customers by email (which is unique and matches our author name mapping)
      for (const customer of data) {
        const emailKey = customer.email.toLowerCase()
        const authorNameForEmail = emailToAuthorName.get(emailKey)
        const fullName = `${customer.first_name} ${customer.last_name}`
        
        // Map by full name
        customerMap.set(fullName, customer.id)
        
        // Map by original author name if we have it
        if (authorNameForEmail) {
          customerMap.set(authorNameForEmail, customer.id)
        }
        
        // Update existing customers map
        existingCustomersByEmail.set(emailKey, customer.id)
      }
      created += data.length
    }
  }
  
  console.log(`\n✅ Created ${created} customers\n`)
  return customerMap
}

/**
 * STAGE 9: Create reviews for services
 * Depends on: services (Stage 5), users (Stage 1), images (uploaded during creation)
 */
async function createReviewsForServices(
  supabase: any,
  services: any[],
  hosts: any[],
  categoryConfigMap: Map<string, any>,
  config: any,
  userMap: Map<string, string> // email -> user_id from Stage 1
): Promise<number> {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 9: Creating reviews for services')
  console.log('='.repeat(60))
  console.log(`\n📦 Creating reviews for services...\n`)
  
  let totalReviews = 0
  const batchSize = 100
  const reviews: any[] = []
  const hostMap = new Map(hosts.map(h => [h.id, h.name]))
  let created = 0
  
  // Get all existing users that can be reviewers (not hosts)
  const { data: allUsers } = await supabase
    .from('users')
    .select('id, email, first_name, last_name')
    .order('created_at', { ascending: true })
    .limit(5000) // Only use first 5000 users
  
  if (!allUsers || allUsers.length === 0) {
    console.log('⚠️  No users available, skipping review creation')
    return 0
  }
  
  // Get user IDs available for reviews (exclude hosts)
  // Since hosts use first N users, reviewers can use all remaining users
  const hostUserIds = new Set(Array.from(hostUserMap.values()))
  const reviewerUserIds = allUsers.filter((u: any) => !hostUserIds.has(u.id)).map((u: any) => u.id)
  
  // If we don't have enough reviewers, use all users and allow overlap
  if (reviewerUserIds.length === 0) {
    console.log('⚠️  All users are hosts, using all users for reviews (allowing overlap)')
    reviewerUserIds.push(...allUsers.map((u: any) => u.id))
  }
  
  // Calculate estimated reviewer count
  const estimatedReviewerCount = Math.ceil(
    config.totalServices * 
    (config.reviews.servicesWithReviews / 100) * 
    ((config.reviews.reviewsPerService.min + config.reviews.reviewsPerService.max) / 2)
  )
  
  console.log(`📊 Using ${reviewerUserIds.length} reviewer users`)
  console.log(`   Will distribute ~${Math.ceil(estimatedReviewerCount / reviewerUserIds.length)} reviews per user`)
  
  // Fetch services with categories
  const serviceIds = services.map(s => s.id)
  const { data: servicesWithCategories } = await supabase
    .from('services')
    .select('id, category_id, rating, review_count, host_id')
    .in('id', serviceIds)
  
  // Get categories
  const { data: categories } = await supabase
    .from('categories')
    .select('id, slug')
  
  const categoryMap = new Map(categories?.map((c: any) => [c.id, c]) || [])
  
  // Collect service review decisions (one pass only)
  const serviceReviewDecisions = new Map<string, { reviewCount: number; serviceRating: number }>()
  
  for (const serviceData of servicesWithCategories || []) {
    const service = services.find(s => s.id === serviceData.id)
    if (!service) continue
    
    const category = categoryMap.get(serviceData.category_id)
    if (!category) continue
    
    // Check if service should have reviews (store decision)
    const shouldHaveReviews = Math.random() * 100 <= config.reviews.servicesWithReviews
    
    if (!shouldHaveReviews) {
      continue
    }
    
    const serviceRating = serviceData.rating || generateRating()
    const reviewCount = serviceData.review_count || generateReviewCount(serviceRating)
    
    // Store review decision
    serviceReviewDecisions.set(serviceData.id, { reviewCount, serviceRating })
  }
  
  // Create reviews using stored decisions and existing users
  let reviewerIndex = 0
  for (const serviceData of servicesWithCategories || []) {
    const service = services.find(s => s.id === serviceData.id)
    if (!service) continue
    
    const category = categoryMap.get(serviceData.category_id)
    if (!category) continue
    
    // Get stored review decision
    const reviewDecision = serviceReviewDecisions.get(serviceData.id)
    if (!reviewDecision) {
      continue // Service should not have reviews
    }
    
    const hostName = hostMap.get(serviceData.host_id) || 'Host'
    const { reviewCount, serviceRating } = reviewDecision
    
    // Generate reviews with ratings that average to service rating
    for (let i = 0; i < reviewCount; i++) {
      // Get user_id for this review (cycle through reviewer users)
      const userId = reviewerUserIds[reviewerIndex % reviewerUserIds.length]
      reviewerIndex++
      
      // Get user's full name for author field
      const user = allUsers?.find((u: any) => u.id === userId)
      const author = user ? `${user.first_name} ${user.last_name}` : generateReviewAuthor()
      
      // Generate rating close to service rating (with some variance)
      const baseRating = serviceRating || 4.5
      const variance = (Math.random() - 0.5) * 1.5 // -0.75 to +0.75
      const reviewRating = Math.max(1, Math.min(5, Math.round((baseRating + variance) * 2) / 2))
      
      const reviewData = await generateReviewData(service.id, hostName, category.slug, reviewRating, userId, supabase)
      
      // Update author to match user name
      reviewData.author = author
      
      // 7% of reviews get a host reply
      if (Math.random() < 0.07) {
        reviewData.host_reply = generateHostReply(reviewRating, author)
      }
      
      reviews.push(reviewData)
      totalReviews++
      
      // Add small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
      
      // Insert in batches
      if (reviews.length >= batchSize) {
        const { error } = await supabase
          .from('reviews')
          .insert(reviews)
          .select()
        
        if (error) {
          console.error(`Error creating reviews batch:`, error.message)
        } else {
          created += reviews.length
          if (enterpriseSeedConfig.enableProgress && created % 1000 === 0) {
            console.log(`  ✅ Created ${created} reviews...`)
          }
        }
        
        reviews.length = 0 // Clear array
      }
    }
  }
  
  // Insert remaining reviews
  if (reviews.length > 0) {
    const { error } = await supabase
      .from('reviews')
      .insert(reviews)
      .select()
    
    if (error) {
      console.error(`Error creating final reviews batch:`, error.message)
    } else {
      created += reviews.length
    }
  }
  
  console.log(`\n✅ Stage 9 Complete: Created ${totalReviews} reviews\n`)
  return totalReviews
}

/**
 * STAGE 8: Create qualifications for hosts
 * Depends on: hosts (Stage 4)
 */
async function createQualificationsForHosts(
  supabase: any,
  hosts: any[],
  categories: any[],
  config: any
): Promise<number> {
    console.log('\n' + '='.repeat(60))
    console.log('STAGE 8: Creating qualifications for hosts')
    console.log('='.repeat(60))
    console.log(`\n📦 Creating qualifications for hosts...\n`)
  let totalQualifications = 0
  const batchSize = 100
  const qualifications: any[] = []
  const hostCategoryMap = new Map<string, any>() // Map host ID to their primary category
  
  // Create category map for hosts
  for (const host of hosts) {
    const category = getRandomItem(categories)
    hostCategoryMap.set(host.id, category)
  }
  
  for (const host of hosts) {
    // Check if host should have qualifications
    if (!config || Math.random() * 100 > config.hostsWithQualifications) {
      continue
    }
    
    const category = hostCategoryMap.get(host.id) || categories[0]
    const qualificationCount = config?.qualificationsPerHost 
      ? getRandomNumber(config.qualificationsPerHost.min, config.qualificationsPerHost.max)
      : generateQualificationCount()
    const years = getRandomNumber(5, 25)
    const specialty = getSpecialty(category.slug)
    const hostName = host.name
    
    const types: ('experience' | 'highlight' | 'education')[] = ['experience', 'highlight', 'education']
    const selectedTypes = getRandomItems(types, Math.min(qualificationCount, types.length))
    
    for (const type of selectedTypes) {
      const qualification = generateQualification(category.slug, hostName, type, years, specialty)
      qualifications.push({
        host_id: host.id,
        ...qualification
      })
      totalQualifications++
      
      // Insert in batches
      if (qualifications.length >= batchSize) {
        const { error } = await supabase
          .from('qualifications')
          .insert(qualifications)
          .select()
        
        if (error) {
          console.error(`Error creating qualifications batch:`, error.message)
        }
        
        qualifications.length = 0 // Clear array
      }
    }
  }
  
  // Insert remaining qualifications
  if (qualifications.length > 0) {
    const { error } = await supabase
      .from('qualifications')
      .insert(qualifications)
      .select()
    
    if (error) {
      console.error(`Error creating final qualifications batch:`, error.message)
    }
  }
  
  console.log(`\n✅ Stage 8 Complete: Created ${totalQualifications} qualifications\n`)
  return totalQualifications
}

/**
 * STAGE 1: Use existing users (no creation needed)
 * Uses existing public.users instead of creating new ones
 */
async function stage1_useExistingUsers(supabase: any, hostCount: number, estimatedReviewerCount: number): Promise<Map<string, string>> {
  console.log('\n' + '='.repeat(60))
  console.log('STAGE 1: Using existing users')
  console.log('='.repeat(60))
  
  console.log(`\n📋 Fetching existing users from public.users...`)
  
  // Fetch all existing users
  const { data: allUsers, error: usersError } = await supabase
    .from('users')
    .select('id, email, first_name, last_name')
    .order('created_at', { ascending: true })
    .limit(5000) // Only use first 5000 users
  
  if (usersError || !allUsers || allUsers.length === 0) {
    console.error('Error: No users found in public.users table')
    console.error('Please run the cleanup migration first to ensure you have users')
    process.exit(1)
  }
  
  console.log(`✅ Found ${allUsers.length} existing users`)
  
  if (allUsers.length < hostCount) {
    console.warn(`⚠️  Warning: Only ${allUsers.length} users available, but need ${hostCount} hosts`)
    console.warn(`   Will use all available users as hosts`)
  }
  
  // Create email -> user_id map
  const authUserMap = new Map<string, string>()
  for (const user of allUsers) {
    userMap.set(user.email, user.id)
    authUserMap.set(user.email, user.id)
  }
  
  console.log(`✅ Stage 1 Complete: Using ${allUsers.length} existing users\n`)
  console.log(`   These users will be distributed as:`)
  console.log(`   - ${Math.min(hostCount, allUsers.length)} hosts`)
  console.log(`   - ${Math.max(0, allUsers.length - hostCount)} reviewers`)
  
  return authUserMap
}

/**
 * STAGE 2: Create profiles for users
 */
async function stage2_createProfiles(supabase: any): Promise<number> {
  console.log('='.repeat(60))
  console.log('STAGE 2: Creating profiles for users')
  console.log('='.repeat(60))
  
  // Get all users
  const { data: users, error } = await supabase
    .from('users')
    .select('id, first_name, last_name')
  
  if (error || !users || users.length === 0) {
    console.log('⚠️  No users found, skipping profile creation')
    return 0
  }
  
  console.log(`\n📝 Creating profiles for ${users.length} users...`)
  
  const profiles: any[] = []
  let created = 0
  
  for (const user of users) {
    profiles.push({
      user_id: user.id,
      avatar_image_id: null, // Will be set later when images are uploaded
      bio: null,
      role: Math.random() > 0.5 ? 'host' : 'customer', // Random assignment
      profile_link: null
    })
    
    // Insert in batches
    if (profiles.length >= 100) {
      const { error: insertError } = await supabase
        .from('profiles')
        .insert(profiles)
        .select('id')
      
      if (insertError) {
        console.error(`Error creating profiles batch:`, insertError.message)
      } else {
        created += profiles.length
        if (enterpriseSeedConfig.enableProgress) {
          console.log(`  ✅ Created ${created}/${users.length} profiles...`)
        }
      }
      
      profiles.length = 0
    }
  }
  
  // Insert remaining profiles
  if (profiles.length > 0) {
    const { error: insertError } = await supabase
      .from('profiles')
      .insert(profiles)
      .select('id')
    
    if (insertError) {
      console.error(`Error creating profiles batch:`, insertError.message)
    } else {
      created += profiles.length
    }
  }
  
  console.log(`✅ Stage 2 Complete: Created ${created} profiles\n`)
  return created
}

/**
 * Verify service completeness - ensures all services have complete detail page data
 */
async function verifyServiceCompleteness(supabase: any, services: any[]): Promise<{
  complete: number
  incomplete: number
  issues: Array<{ serviceId: string; serviceTitle: string; issues: string[] }>
}> {
  console.log('\n' + '='.repeat(60))
  console.log('VERIFICATION: Checking service data completeness')
  console.log('='.repeat(60))
  console.log(`\n🔍 Verifying ${services.length} services...\n`)
  
  const issues: Array<{ serviceId: string; serviceTitle: string; issues: string[] }> = []
  let complete = 0
  let incomplete = 0
  
  // Fetch all services with related data in batches
  const batchSize = 100
  for (let i = 0; i < services.length; i += batchSize) {
    const batch = services.slice(i, i + batchSize)
    const serviceIds = batch.map(s => s.id)
    
    // Fetch services with images, hosts, categories
    const { data: servicesData } = await supabase
      .from('services')
      .select(`
        id,
        title,
        image_id,
        host_id,
        category_id,
        hosts(id, avatar_image_id),
        categories(id, image_id)
      `)
      .in('id', serviceIds)
    
    if (!servicesData) continue
    
    for (const service of servicesData) {
      const serviceIssues: string[] = []
      
      // Check main image
      if (!service.image_id) {
        serviceIssues.push('Missing main image (image_id)')
      } else {
        const { data: image } = await supabase
          .from('images')
          .select('id')
          .eq('id', service.image_id)
          .single()
        if (!image) {
          serviceIssues.push('Main image_id references non-existent image')
        }
      }
      
      // Check host and host avatar
      const host = Array.isArray(service.hosts) ? service.hosts[0] : service.hosts
      if (!service.host_id || !host) {
        serviceIssues.push('Missing host')
      } else if (host.avatar_image_id) {
        const { data: hostAvatar } = await supabase
          .from('images')
          .select('id')
          .eq('id', host.avatar_image_id)
          .single()
        if (!hostAvatar) {
          serviceIssues.push('Host avatar_image_id references non-existent image')
        }
      }
      
      // Check category and category image
      const category = Array.isArray(service.categories) ? service.categories[0] : service.categories
      if (!service.category_id || !category) {
        serviceIssues.push('Missing category')
      } else if (category.image_id) {
        const { data: categoryImage } = await supabase
          .from('images')
          .select('id')
          .eq('id', category.image_id)
          .single()
        if (!categoryImage) {
          serviceIssues.push('Category image_id references non-existent image')
        }
      }
      
      // Check portfolio images
      const { count: portfolioCount } = await supabase
        .from('service_portfolio_images')
        .select('*', { count: 'exact', head: true })
        .eq('service_id', service.id)
      
      if (!portfolioCount || portfolioCount === 0) {
        serviceIssues.push('Missing portfolio images')
      }
      
      // Check service packages
      const { count: packageCount } = await supabase
        .from('service_packages')
        .select('*', { count: 'exact', head: true })
        .eq('service_id', service.id)
      
      if (!packageCount || packageCount === 0) {
        serviceIssues.push('Missing service packages')
      } else {
        // Check package images
        const { data: packages } = await supabase
          .from('service_packages')
          .select('image_id')
          .eq('service_id', service.id)
          .not('image_id', 'is', null)
        
        if (packages && packages.length > 0) {
          const packageImageIds = packages.map(p => p.image_id).filter(Boolean)
          const { data: packageImages } = await supabase
            .from('images')
            .select('id')
            .in('id', packageImageIds)
          
          if (!packageImages || packageImages.length < packageImageIds.length) {
            serviceIssues.push('Some package image_ids reference non-existent images')
          }
        }
      }
      
      // Check reviews
      const { count: reviewCount } = await supabase
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .eq('service_id', service.id)
      
      if (!reviewCount || reviewCount === 0) {
        serviceIssues.push('Missing reviews')
      } else {
        // Check review user avatars
        const { data: reviews } = await supabase
          .from('reviews')
          .select('user_id, author_avatar_image_id')
          .eq('service_id', service.id)
          .not('user_id', 'is', null)
          .limit(10) // Sample check
        
        if (reviews && reviews.length > 0) {
          for (const review of reviews) {
            if (review.user_id) {
              const { data: user } = await supabase
                .from('users')
                .select('id')
                .eq('id', review.user_id)
                .single()
              if (!user) {
                serviceIssues.push('Review user_id references non-existent user')
                break
              }
            }
            if (review.author_avatar_image_id) {
              const { data: avatarImage } = await supabase
                .from('images')
                .select('id')
                .eq('id', review.author_avatar_image_id)
                .single()
              if (!avatarImage) {
                serviceIssues.push('Review author_avatar_image_id references non-existent image')
                break
              }
            }
          }
        }
      }
      
      // Check host qualifications
      if (service.host_id) {
        const { count: qualCount } = await supabase
          .from('qualifications')
          .select('*', { count: 'exact', head: true })
          .eq('host_id', service.host_id)
        
        if (!qualCount || qualCount === 0) {
          serviceIssues.push('Host missing qualifications')
        }
      }
      
      if (serviceIssues.length > 0) {
        incomplete++
        issues.push({
          serviceId: service.id,
          serviceTitle: service.title,
          issues: serviceIssues
        })
      } else {
        complete++
      }
    }
    
    if (enterpriseSeedConfig.enableProgress && (i + batchSize) % 500 === 0) {
      console.log(`  ✅ Verified ${Math.min(i + batchSize, services.length)}/${services.length} services...`)
    }
  }
  
  console.log(`\n✅ Verification Complete:`)
  console.log(`   Complete services: ${complete}/${services.length} (${((complete / services.length) * 100).toFixed(1)}%)`)
  console.log(`   Incomplete services: ${incomplete}/${services.length} (${((incomplete / services.length) * 100).toFixed(1)}%)`)
  
  if (issues.length > 0) {
    console.log(`\n⚠️  Found ${issues.length} services with issues:`)
    // Show first 10 issues
    const issuesToShow = issues.slice(0, 10)
    for (const issue of issuesToShow) {
      console.log(`   - ${issue.serviceTitle} (${issue.serviceId.substring(0, 8)}...):`)
      issue.issues.forEach(i => console.log(`     • ${i}`))
    }
    if (issues.length > 10) {
      console.log(`   ... and ${issues.length - 10} more services with issues`)
    }
  }
  
  return { complete, incomplete, issues }
}

/**
 * Verify image uploads and accessibility
 */
async function verifyImageUploads(supabase: any): Promise<{
  totalImages: number
  validImageIds: number
  invalidImageIds: number
  imagesWithMetadata: number
  issues: string[]
}> {
  console.log('\n' + '='.repeat(60))
  console.log('VERIFICATION: Checking image uploads')
  console.log('='.repeat(60))
  console.log(`\n🔍 Verifying images...\n`)
  
  const issues: string[] = []
  
  // Get total image count
  const { count: totalImages } = await supabase
    .from('images')
    .select('*', { count: 'exact', head: true })
  
  if (!totalImages || totalImages === 0) {
    issues.push('No images found in images table')
    return {
      totalImages: 0,
      validImageIds: 0,
      invalidImageIds: 0,
      imagesWithMetadata: 0,
      issues
    }
  }
  
  // Check images in batches
  const batchSize = 100
  let validImageIds = 0
  let invalidImageIds = 0
  let imagesWithMetadata = 0
  
  for (let i = 0; i < totalImages; i += batchSize) {
    const { data: images } = await supabase
      .from('images')
      .select('id, url, width, height')
      .range(i, i + batchSize - 1)
    
    if (!images) continue
    
    for (const image of images) {
      // Check if image_id is a valid UUID
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      if (uuidRegex.test(image.id)) {
        validImageIds++
      } else {
        invalidImageIds++
        issues.push(`Invalid image_id format: ${image.id}`)
      }
      
      // Check if URL is valid
      try {
        new URL(image.url)
      } catch {
        invalidImageIds++
        issues.push(`Invalid image URL: ${image.url}`)
        continue
      }
      
      // Check if metadata exists
      if (image.width && image.height) {
        imagesWithMetadata++
      }
    }
    
    if (enterpriseSeedConfig.enableProgress && (i + batchSize) % 500 === 0) {
      console.log(`  ✅ Verified ${Math.min(i + batchSize, totalImages)}/${totalImages} images...`)
    }
  }
  
  console.log(`\n✅ Image Verification Complete:`)
  console.log(`   Total images: ${totalImages}`)
  console.log(`   Valid image IDs: ${validImageIds}`)
  console.log(`   Invalid image IDs: ${invalidImageIds}`)
  console.log(`   Images with metadata: ${imagesWithMetadata}/${totalImages} (${((imagesWithMetadata / totalImages) * 100).toFixed(1)}%)`)
  
  if (issues.length > 0) {
    console.log(`\n⚠️  Found ${issues.length} image issues`)
    // Show first 10 issues
    const issuesToShow = issues.slice(0, 10)
    issuesToShow.forEach(issue => console.log(`   - ${issue}`))
    if (issues.length > 10) {
      console.log(`   ... and ${issues.length - 10} more issues`)
    }
  }
  
  return {
    totalImages: totalImages || 0,
    validImageIds,
    invalidImageIds,
    imagesWithMetadata,
    issues
  }
}

/**
 * Main seeding function - NOW WITH STAGES
 */
async function seedEnterprise() {
  const startTime = Date.now()
  let totalServices = 0
  let totalHosts = 0
  let totalPackages = 0
  let totalReviews = 0
  let totalQualifications = 0
  
  try {
    const supabase = createAdminClient()
    
    console.log('🚀 Starting enterprise-grade service seeding (STAGED APPROACH)...\n')
    console.log(`📊 Target: ${enterpriseSeedConfig.totalServices} services\n`)
    
    // Get all categories
    console.log('📋 Fetching categories...\n')
    const { data: categories, error: categoryError } = await supabase
      .from('categories')
      .select('id, name, slug')
      .eq('status', 'available')
      .order('name', { ascending: true })
    
    if (categoryError || !categories || categories.length === 0) {
      console.error('Error: No categories found. Please run the base schema migration first.')
      process.exit(1)
    }
    
    console.log(`✅ Found ${categories.length} categories\n`)
    
    // Map category slugs to config
    const categoryConfigMap = new Map(
      enterpriseSeedConfig.categories.map(config => [config.slug, config])
    )
    
    // Calculate service counts
    const serviceCounts = calculateServiceCounts(enterpriseSeedConfig)
    
    // STAGE 1: Use existing users (no creation needed)
    totalHosts = enterpriseSeedConfig.hosts.total
    const estimatedReviews = Math.ceil(enterpriseSeedConfig.totalServices * enterpriseSeedConfig.reviews.servicesWithReviews / 100 * 
      (enterpriseSeedConfig.reviews.reviewsPerService.min + enterpriseSeedConfig.reviews.reviewsPerService.max) / 2)
    const authUserMap = await stage1_useExistingUsers(supabase, totalHosts, estimatedReviews)
    
    // UserMap is already populated in stage1_useExistingUsers
    
    // STAGE 2: Create profiles for users (depends on users existing)
    await stage2_createProfiles(supabase)
    
    // STAGE 3: Upload images and create image records (needed before hosts/services)
    // This happens during host/service creation, but we ensure images table is ready
    
    // STAGE 4: Create hosts (with avatar_image_id from uploaded images)
    // Update createHosts to use avatar_image_id instead of avatar URL
    const hosts = await createHosts(supabase, totalHosts, categories, authUserMap)
    
    if (hosts.length === 0) {
      console.error('Error: No hosts created')
      process.exit(1)
    }
    
    // Create services for each category
    const allServices: any[] = []
    
    for (let i = 0; i < categories.length; i++) {
      const category = categories[i]
      const config = categoryConfigMap.get(category.slug)
      
      if (!config) {
        console.log(`⚠️  Skipping category ${category.name} (no config found)`)
        continue
      }
      
      const serviceCount = serviceCounts[i] || 0
      if (serviceCount === 0) {
        console.log(`⚠️  Skipping category ${category.name} (0 services)`)
        continue
      }
      
      // Get hosts for this category (distribute hosts across categories)
      const categoryHostCount = Math.ceil((serviceCount / enterpriseSeedConfig.totalServices) * totalHosts)
      const categoryHosts = getRandomItems(hosts, Math.min(categoryHostCount, hosts.length))
      
      const services = await createServicesForCategory(
        supabase,
        { ...category, ...config },
        serviceCount,
        categoryHosts,
        hosts
      )
      
      allServices.push(...services)
      totalServices += services.length
    }
    
    console.log(`\n✅ Stage 5 Complete: Created ${totalServices} services across ${categories.length} categories\n`)
    
    // Create packages for all services
    totalPackages = await createPackagesForServices(
      supabase,
      allServices,
      categoryConfigMap,
      enterpriseSeedConfig
    )
    
    // STAGE 8: Create qualifications for all hosts (depends on hosts existing)
    totalQualifications = await createQualificationsForHosts(
      supabase,
      hosts,
      categories,
      enterpriseSeedConfig.qualifications
    )
    
    // STAGE 9: Create reviews for all services (depends on services and users existing)
    totalReviews = await createReviewsForServices(
      supabase,
      allServices,
      hosts,
      categoryConfigMap,
      enterpriseSeedConfig,
      userMap
    )
    
    // Calculate execution time
    const executionTime = ((Date.now() - startTime) / 1000 / 60).toFixed(2)
    
    // Final report
    console.log('\n' + '='.repeat(60))
    console.log('✅ ENTERPRISE SEEDING COMPLETED SUCCESSFULLY!')
    console.log('='.repeat(60))
    // Get customer count
    const { data: customersData, error: customersError } = await supabase
      .from('customers')
      .select('id', { count: 'exact' })
    
    const totalCustomers = customersData?.length || 0
    
    // Get image count
    const { count: totalImages, error: imagesError } = await supabase
      .from('images')
      .select('*', { count: 'exact', head: true })
    
    if (imagesError) {
      console.error('Error getting image count:', imagesError)
    }
    
    // Get user count
    const { count: totalUsers, error: usersCountError } = await supabase
      .from('users')
      .select('*', { count: 'exact', head: true })
    
    if (usersCountError) {
      console.error('Error getting user count:', usersCountError)
    }
    
    console.log(`\n📊 Statistics:`)
    console.log(`   Services: ${totalServices}`)
    console.log(`   Hosts: ${totalHosts}`)
    console.log(`   Users: ${totalUsers || 0} (public.users)`)
    console.log(`   Packages: ${totalPackages}`)
    console.log(`   Reviews: ${totalReviews}`)
    console.log(`   Qualifications: ${totalQualifications}`)
    console.log(`   Images: ${totalImages || 0} (${imageUploadCount} uploaded, ${imageUploadCacheHits} cache hits)`)
    console.log(`   Execution time: ${executionTime} minutes`)
    console.log(`\n🔑 Login Credentials:`)
    console.log(`   All users can login with:`)
    console.log(`   Password: BookNgo2024!`)
    console.log(`   Email: [any user email from the database]`)
    console.log(`   Example format: john.smith@bookngo.social`)
    console.log(`   Note: All emails are auto-confirmed, so users can login immediately`)
    console.log(`\n💡 You can now visit: http://localhost:3021`)
    console.log(`   Services are distributed across ${categories.length} categories`)
    console.log(`   All images have been uploaded to Cloudinary with webp transformation`)
    
    // Run verification checks
    console.log('\n' + '='.repeat(60))
    console.log('RUNNING POST-SEED VERIFICATION')
    console.log('='.repeat(60))
    
    // Verify image uploads
    const imageVerification = await verifyImageUploads(supabase)
    
    // Verify service completeness
    const completenessVerification = await verifyServiceCompleteness(supabase, allServices)
    
    // Final verification summary
    console.log('\n' + '='.repeat(60))
    console.log('VERIFICATION SUMMARY')
    console.log('='.repeat(60))
    console.log(`✅ Image Verification: ${imageVerification.validImageIds}/${imageVerification.totalImages} valid images`)
    console.log(`✅ Service Completeness: ${completenessVerification.complete}/${allServices.length} complete services`)
    if (completenessVerification.incomplete > 0) {
      console.log(`⚠️  ${completenessVerification.incomplete} services need attention`)
    }
    console.log('='.repeat(60) + '\n')
    
  } catch (error: any) {
    console.error('\n❌ Error seeding database:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    console.error('\nStack trace:', error.stack)
    process.exit(1)
  }
}

// Run the seed script
seedEnterprise()

