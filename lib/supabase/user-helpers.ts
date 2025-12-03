/**
 * User Helper Functions
 * Distinguishes between service providers (hosts) and customers
 * 
 * A user can be BOTH:
 * - Service Provider: If they own services (services.user_id = users.id)
 * - Customer: If they book/review services (reviews.user_id = users.id)
 */

import { createClient } from './server'
import { type User } from '@/types'

/**
 * Check if a user is a service provider (owns services)
 */
export async function isServiceProvider(userId: string): Promise<boolean> {
  try {
    const supabase = await createClient()
    
    const { count, error } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    
    if (error) {
      console.error('Error checking service provider:', error)
      return false
    }
    
    return (count || 0) > 0
  } catch (error) {
    console.error('Error in isServiceProvider:', error)
    return false
  }
}

/**
 * Check if a user is a customer (has reviews/bookings)
 */
export async function isCustomer(userId: string): Promise<boolean> {
  try {
    const supabase = await createClient()
    
    const { count, error } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    
    if (error) {
      console.error('Error checking customer:', error)
      return false
    }
    
    return (count || 0) > 0
  } catch (error) {
    console.error('Error in isCustomer:', error)
    return false
  }
}

/**
 * Get all service providers (users who own services)
 */
export async function getServiceProviders(): Promise<User[]> {
  try {
    const supabase = await createClient()
    
    // Get unique user_ids from services
    const { data: servicesData, error: servicesError } = await supabase
      .from('services')
      .select('user_id')
      .not('user_id', 'is', null)
    
    if (servicesError || !servicesData) {
      console.error('Error fetching service providers:', servicesError)
      return []
    }
    
    const uniqueUserIds = [...new Set(servicesData.map(s => s.user_id).filter(Boolean))]
    
    if (uniqueUserIds.length === 0) {
      return []
    }
    
    // Fetch user details
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, role, created_at, updated_at')
      .in('id', uniqueUserIds)
    
    if (usersError || !users) {
      console.error('Error fetching users:', usersError)
      return []
    }
    
    return users.map((user: any) => ({
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      avatar_url: undefined, // Will be fetched from profile if needed
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }))
  } catch (error) {
    console.error('Error in getServiceProviders:', error)
    return []
  }
}

/**
 * Get all customers (users who have written reviews)
 */
export async function getCustomers(): Promise<User[]> {
  try {
    const supabase = await createClient()
    
    // Get unique user_ids from reviews
    const { data: reviews, error: reviewsError } = await supabase
      .from('reviews')
      .select('user_id')
      .not('user_id', 'is', null)
    
    if (reviewsError || !reviews) {
      console.error('Error fetching customers:', reviewsError)
      return []
    }
    
    const uniqueUserIds = [...new Set(reviews.map(r => r.user_id).filter(Boolean))]
    
    if (uniqueUserIds.length === 0) {
      return []
    }
    
    // Fetch user details
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, role, created_at, updated_at')
      .in('id', uniqueUserIds)
    
    if (usersError || !users) {
      console.error('Error fetching users:', usersError)
      return []
    }
    
    return users.map((user: any) => ({
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      avatar_url: undefined, // Will be fetched from profile if needed
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }))
  } catch (error) {
    console.error('Error in getCustomers:', error)
    return []
  }
}

/**
 * Get user with their roles (service provider, customer, or both)
 */
export async function getUserWithRoles(userId: string): Promise<{
  user: User | null
  isServiceProvider: boolean
  isCustomer: boolean
  serviceCount?: number
  reviewCount?: number
}> {
  try {
    const supabase = await createClient()
    
    // Fetch user
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, first_name, last_name, email, role, created_at, updated_at')
      .eq('id', userId)
      .single()
    
    if (userError || !user) {
      return {
        user: null,
        isServiceProvider: false,
        isCustomer: false,
      }
    }
    
    // Fetch profile for avatar_url (phone and location are in profile, not user)
    let avatar_url: string | undefined = undefined
    const { data: profile } = await supabase
      .from('profiles')
      .select(`
        avatar_image_id,
        avatar_image:images(url)
      `)
      .eq('user_id', userId)
      .single()
    
    const avatarImage = Array.isArray(profile?.avatar_image) 
      ? profile.avatar_image[0] 
      : profile?.avatar_image
    if (avatarImage?.url) {
      avatar_url = avatarImage.url
    } else if (profile?.avatar_image_id) {
      const { data: avatarImage } = await supabase
        .from('images')
        .select('url')
        .eq('id', profile.avatar_image_id)
        .single()
      if (avatarImage) {
        avatar_url = avatarImage.url
      }
    }
    
    const userObj: User = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      avatar_url,
      role: user.role,
      created_at: user.created_at,
      updated_at: user.updated_at,
    }
    
    // Check service provider status
    const { count: serviceCount } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    
    // Check customer status
    const { count: reviewCount } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
    
    return {
      user: userObj,
      isServiceProvider: (serviceCount || 0) > 0,
      isCustomer: (reviewCount || 0) > 0,
      serviceCount: serviceCount || 0,
      reviewCount: reviewCount || 0,
    }
  } catch (error) {
    console.error('Error in getUserWithRoles:', error)
    return {
      user: null,
      isServiceProvider: false,
      isCustomer: false,
    }
  }
}

