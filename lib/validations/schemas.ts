/**
 * Zod validation schemas for all entities
 */

import { z } from 'zod'

// ============================================================================
// HOST SCHEMAS
// ============================================================================

export const hostSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  avatar_image_id: z.string().uuid('Avatar image ID must be a valid UUID').optional().nullable(),
  avatar: z.string().url().optional().nullable(), // For backward compatibility
  role: z.string().optional().nullable(),
  profileLink: z.string().url().optional().nullable(),
})

export const hostUpdateSchema = hostSchema.partial()

// ============================================================================
// CATEGORY SCHEMAS
// ============================================================================

export const categorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  slug: z
    .string()
    .min(1, 'Slug is required')
    .max(255)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  image_id: z.string().uuid('Image ID must be a valid UUID').optional().nullable(),
  count: z.number().int().min(0).optional().nullable(),
  status: z.enum(['available', 'coming-soon']).optional(),
  description: z.string().optional().nullable(),
})

export const categoryUpdateSchema = categorySchema.partial()

// ============================================================================
// SERVICE SCHEMAS
// ============================================================================

export const cancellationPolicySchema = z.object({
  type: z.enum(['free', 'moderate', 'strict', 'custom']),
  description: z.string().optional().nullable(),
  daysBefore: z.number().int().min(0).optional().nullable(),
})

export const guestRequirementsSchema = z.object({
  minAge: z.number().int().min(0).optional().nullable(),
  maxGuests: z.number().int().min(1).optional().nullable(),
  description: z.string().optional().nullable(),
})

export const accessibilityInfoSchema = z.object({
  description: z.string().optional().nullable(),
  learnMoreLink: z.string().url().optional().nullable(),
})

export const locationInfoSchema = z.object({
  serviceAreas: z.array(z.string()).optional().nullable(),
  canComeToYou: z.boolean().optional(),
  canComeToMe: z.boolean().optional(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
})

export const serviceSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().optional().nullable(),
  fullDescription: z.string().optional().nullable(),
  shortDescription: z.string().optional().nullable(),
  image_id: z.string().uuid('Image ID must be a valid UUID').optional().nullable(),
  image: z.string().url('Image must be a valid URL').optional(), // For backward compatibility
  price: z.number().min(0, 'Price must be positive'),
  priceUnit: z.enum(['group', 'guest', 'person', 'hour', 'day']),
  rating: z.number().min(0).max(5).optional().nullable(),
  reviewCount: z.number().int().min(0).optional(),
  location: z.string().optional().nullable(),
  category_id: z.string().uuid('Category ID must be a valid UUID').optional().nullable(),
  host_id: z.string().uuid('Host ID must be a valid UUID').optional().nullable(),
  serviceType: z.string().optional().nullable(),
  serviceLocation: z.string().optional().nullable(),
  availability: z.enum(['available', 'unavailable', 'limited']).optional(),
  cancellationPolicy: cancellationPolicySchema.optional().nullable(),
  guestRequirements: guestRequirementsSchema.optional().nullable(),
  accessibility: accessibilityInfoSchema.optional().nullable(),
  locationInfo: locationInfoSchema.optional().nullable(),
  portfolioImages: z.array(z.string().url()).optional().nullable(), // Deprecated - use portfolio_image_ids
  portfolio_image_ids: z.array(z.string().uuid()).optional().nullable(),
})

export const serviceUpdateSchema = serviceSchema.partial()

// ============================================================================
// SERVICE PACKAGE SCHEMAS
// ============================================================================

export const servicePackageSchema = z.object({
  service_id: z.string().uuid('Service ID must be a valid UUID'),
  name: z.string().min(1, 'Name is required').max(255),
  price: z.number().min(0, 'Price must be positive'),
  priceUnit: z.enum(['group', 'guest', 'person', 'hour', 'day']),
  duration: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  image_id: z.string().uuid('Image ID must be a valid UUID').optional().nullable(),
  image: z.string().url().optional().nullable(), // For backward compatibility
})

export const servicePackageUpdateSchema = servicePackageSchema.partial()

// ============================================================================
// QUALIFICATION SCHEMAS
// ============================================================================

export const qualificationSchema = z.object({
  host_id: z.string().uuid('Host ID must be a valid UUID'),
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(1, 'Description is required'),
  icon: z.string().optional().nullable(),
  type: z.enum(['experience', 'highlight', 'education']).optional().nullable(),
})

export const qualificationUpdateSchema = qualificationSchema.partial()

// ============================================================================
// IMAGE SCHEMAS
// ============================================================================

export const imageSchema = z.object({
  url: z.string().url('URL must be a valid URL'),
  alt_text: z.string().optional().nullable(),
  width: z.number().int().min(0).optional().nullable(),
  height: z.number().int().min(0).optional().nullable(),
  size_bytes: z.number().int().min(0).optional().nullable(),
  mime_type: z.string().optional().nullable(),
})

export const imageUpdateSchema = imageSchema.partial()

// ============================================================================
// USER SCHEMAS
// ============================================================================

export const userSchema = z.object({
  id: z.string().uuid('ID must be a valid UUID'),
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Email must be a valid email address'),
  // Note: phone and location are now in profiles table, not users table
})

export const userUpdateSchema = userSchema.partial().omit({ id: true })

// ============================================================================
// PROFILE SCHEMAS
// ============================================================================

export const profileSchema = z.object({
  user_id: z.string().uuid('User ID must be a valid UUID'),
  avatar_image_id: z.string().uuid('Avatar image ID must be a valid UUID').optional().nullable(),
  cover_image_id: z.string().uuid('Cover image ID must be a valid UUID').optional().nullable(),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional().nullable(),
  role: z.string().optional().nullable(),
  profile_link: z.string().url().optional().nullable(),
})

export const profileUpdateSchema = profileSchema.partial()

// ============================================================================
// CUSTOMER SCHEMAS (Deprecated - use User schemas)
// ============================================================================

export const customerSchema = z.object({
  first_name: z.string().min(1, 'First name is required').max(100),
  last_name: z.string().min(1, 'Last name is required').max(100),
  email: z.string().email('Email must be a valid email address'),
  avatar: z.string().url().optional().nullable(),
  location: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
})

export const customerUpdateSchema = customerSchema.partial()

// ============================================================================
// REVIEW SCHEMAS
// ============================================================================

export const reviewSchema = z.object({
  service_id: z.string().uuid('Service ID must be a valid UUID'),
  author: z.string().min(1, 'Author is required').max(255),
  author_avatar_image_id: z.string().uuid('Author avatar image ID must be a valid UUID').optional().nullable(),
  authorAvatar: z.string().url().optional().nullable(), // For backward compatibility
  authorLocation: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5, 'Rating must be between 1 and 5'),
  date: z.string().min(1, 'Date is required'),
  text: z.string().min(1, 'Review text is required'),
  customer_id: z.string().uuid('Customer ID must be a valid UUID').optional().nullable(), // Deprecated - use user_id
  user_id: z.string().uuid('User ID must be a valid UUID').optional().nullable(),
})

export const reviewUpdateSchema = reviewSchema.partial()

export const hostReplySchema = z.object({
  host_reply: z.string().min(1, 'Host reply is required').max(2000, 'Host reply must be less than 2000 characters'),
})

