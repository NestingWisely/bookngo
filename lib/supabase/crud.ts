/**
 * CRUD operations for all entities
 * These functions use the admin client for operations that require elevated permissions
 */

import { createAdminClient } from './admin'
import { createClient } from './server'
import { getService, getHosts, getServicePackages } from './queries'
import {
  type Service,
  type Category,
  type Host,
  type ServicePackage,
  type Qualification,
  type Review,
  type Customer,
  type Image,
  type User,
  type Profile,
} from '@/types'

// ============================================================================
// HOST CRUD OPERATIONS
// ============================================================================

/**
 * Create a new host
 */
export async function createHost(
  host: Omit<Host, 'id' | 'created_at' | 'updated_at'>
): Promise<Host | null> {
  try {
    const supabase = await createClient()

    // If avatar URL is provided, create or get image
    let avatarImageId: string | undefined = host.avatar_image_id
    if (host.avatar && !avatarImageId) {
      const avatarImage = await createOrGetImage({ url: host.avatar })
      avatarImageId = avatarImage?.id
    }

    const { data, error } = await supabase
      .from('hosts')
      .insert({
        name: host.name,
        avatar_image_id: avatarImageId,
        avatar: host.avatar, // Keep for backward compatibility during migration
        role: host.role,
        profile_link: host.profileLink,
      })
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error creating host:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      avatar: data.avatar_image?.url || data.avatar, // For backward compatibility
      role: data.role,
      profileLink: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createHost:', error)
    return null
  }
}

/**
 * Update a host
 */
export async function updateHost(
  id: string,
  updates: Partial<Omit<Host, 'id' | 'created_at' | 'updated_at'>>
): Promise<Host | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.role !== undefined) updateData.role = updates.role
    if (updates.profileLink !== undefined)
      updateData.profile_link = updates.profileLink

    // Handle avatar_image_id
    if (updates.avatar_image_id !== undefined) {
      updateData.avatar_image_id = updates.avatar_image_id
    } else if (updates.avatar && !updates.avatar_image_id) {
      // If avatar URL is provided but not avatar_image_id, create or get image
      const avatarImage = await createOrGetImage({ url: updates.avatar })
      updateData.avatar_image_id = avatarImage?.id
      updateData.avatar = updates.avatar // Keep for backward compatibility
    } else if (updates.avatar !== undefined) {
      updateData.avatar = updates.avatar // Keep for backward compatibility
    }

    const { data, error } = await supabase
      .from('hosts')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error updating host:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      avatar: data.avatar_image?.url || data.avatar, // For backward compatibility
      role: data.role,
      profileLink: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateHost:', error)
    return null
  }
}

/**
 * Delete a host
 */
export async function deleteHost(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('hosts').delete().eq('id', id)

    if (error) {
      console.error('Error deleting host:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteHost:', error)
    return false
  }
}

/**
 * Get a host by ID
 */
export async function getHost(id: string): Promise<Host | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('hosts')
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('id', id)
      .single()

    if (error || !data) {
      console.error('Error fetching host:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      avatar: data.avatar_image?.url || data.avatar, // For backward compatibility
      role: data.role,
      profileLink: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getHost:', error)
    return null
  }
}

// ============================================================================
// CATEGORY CRUD OPERATIONS
// ============================================================================

/**
 * Create a new category
 */
export async function createCategory(
  category: Omit<Category, 'id' | 'created_at' | 'updated_at'>
): Promise<Category | null> {
  try {
    const supabase = await createClient()

    // If image URL is provided, create or get image
    let imageId: string | undefined = category.image_id
    if (category.image_url && !imageId) {
      const image = await createOrGetImage({ url: category.image_url })
      imageId = image?.id
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name: category.name,
        slug: category.slug,
        image_id: imageId,
        image: category.image_url, // Keep for backward compatibility during migration
        count: category.count,
        status: category.status,
        description: category.description,
      })
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error creating category:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      image_id: data.image_id,
      image: data.image
        ? {
            id: data.image.id,
            url: data.image.url,
            alt_text: data.image.alt_text,
            width: data.image.width,
            height: data.image.height,
            size_bytes: data.image.size_bytes,
            mime_type: data.image.mime_type,
            created_at: data.image.created_at,
            updated_at: data.image.updated_at,
          }
        : undefined,
      image_url: data.image?.url || data.image, // For backward compatibility
      count: data.count,
      status: data.status,
      description: data.description,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createCategory:', error)
    return null
  }
}

/**
 * Get a category by ID
 */
export async function getCategory(id: string): Promise<Category | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('categories')
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('id', id)
      .single()

    if (error || !data) {
      console.error('Error fetching category:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      image_id: data.image_id,
      image: data.image
        ? {
            id: data.image.id,
            url: data.image.url,
            alt_text: data.image.alt_text,
            width: data.image.width,
            height: data.image.height,
            size_bytes: data.image.size_bytes,
            mime_type: data.image.mime_type,
            created_at: data.image.created_at,
            updated_at: data.image.updated_at,
          }
        : undefined,
      image_url: data.image?.url || data.image, // For backward compatibility
      count: data.count,
      status: data.status,
      description: data.description,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getCategory:', error)
    return null
  }
}

/**
 * Update a category
 */
export async function updateCategory(
  id: string,
  updates: Partial<Omit<Category, 'id' | 'created_at' | 'updated_at'>>
): Promise<Category | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.slug !== undefined) updateData.slug = updates.slug
    if (updates.count !== undefined) updateData.count = updates.count
    if (updates.status !== undefined) updateData.status = updates.status
    if (updates.description !== undefined)
      updateData.description = updates.description

    // Handle image_id
    if (updates.image_id !== undefined) {
      updateData.image_id = updates.image_id
    } else if (updates.image_url && !updates.image_id) {
      // If image URL is provided but not image_id, create or get image
      const image = await createOrGetImage({ url: updates.image_url })
      updateData.image_id = image?.id
      updateData.image = updates.image_url // Keep for backward compatibility
    } else if (updates.image_url !== undefined) {
      updateData.image = updates.image_url // Keep for backward compatibility
    }

    const { data, error } = await supabase
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error updating category:', error)
      return null
    }

    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      image_id: data.image_id,
      image: data.image
        ? {
            id: data.image.id,
            url: data.image.url,
            alt_text: data.image.alt_text,
            width: data.image.width,
            height: data.image.height,
            size_bytes: data.image.size_bytes,
            mime_type: data.image.mime_type,
            created_at: data.image.created_at,
            updated_at: data.image.updated_at,
          }
        : undefined,
      image_url: data.image?.url || data.image, // For backward compatibility
      count: data.count,
      status: data.status,
      description: data.description,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateCategory:', error)
    return null
  }
}

/**
 * Delete a category
 */
export async function deleteCategory(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting category:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteCategory:', error)
    return false
  }
}

// ============================================================================
// SERVICE CRUD OPERATIONS
// ============================================================================

/**
 * Create a new service
 */
export async function createService(
  service: Omit<Service, 'id' | 'created_at' | 'updated_at'>
): Promise<Service | null> {
  try {
    const supabase = await createClient()

    // If image URL is provided, create or get image
    let imageId: string | undefined = service.image_id
    if (service.image_url && !imageId) {
      const image = await createOrGetImage({ url: service.image_url })
      imageId = image?.id
    }

    const insertData: any = {
      title: service.title,
      description: service.description,
      full_description: service.fullDescription,
      short_description: service.shortDescription,
      image_id: imageId,
      image: service.image_url, // Keep for backward compatibility during migration
      price: service.price,
      price_unit: service.priceUnit,
      rating: service.rating,
      review_count: service.reviewCount || 0,
      location: service.location,
      category_id: service.category_id,
      host_id: service.host_id,
      service_type: service.serviceType,
      service_location: service.serviceLocation,
      availability: service.availability,
      cancellation_policy_type: service.cancellationPolicy?.type,
      cancellation_policy_description:
        service.cancellationPolicy?.description,
      cancellation_policy_days_before:
        service.cancellationPolicy?.daysBefore,
      guest_requirements_min_age: service.guestRequirements?.minAge,
      guest_requirements_max_guests: service.guestRequirements?.maxGuests,
      guest_requirements_description:
        service.guestRequirements?.description,
      accessibility_description: service.accessibility?.description,
      accessibility_learn_more_link: service.accessibility?.learnMoreLink,
      location_service_areas: service.locationInfo?.serviceAreas
        ? JSON.stringify(service.locationInfo.serviceAreas)
        : null,
      location_can_come_to_you: service.locationInfo?.canComeToYou || false,
      location_can_come_to_me: service.locationInfo?.canComeToMe || false,
      location_address: service.locationInfo?.address,
      location_city: service.locationInfo?.city,
      location_state: service.locationInfo?.state,
      location_zip_code: service.locationInfo?.zipCode,
      // Note: portfolio_images JSONB is deprecated, but kept for backward compatibility
      portfolio_images: service.portfolioImages
        ? JSON.stringify(service.portfolioImages)
        : null,
    }

    const { data, error } = await supabase
      .from('services')
      .insert(insertData)
      .select()
      .single()

    if (error || !data) {
      console.error('Error creating service:', error)
      return null
    }

    // Handle portfolio images (if provided as Image objects or URLs)
    if (service.portfolio_images && service.portfolio_images.length > 0) {
      const portfolioImageInserts = []
      for (let i = 0; i < service.portfolio_images.length; i++) {
        const portfolioImage = service.portfolio_images[i]
        let portfolioImageId: string | undefined

        if (typeof portfolioImage === 'string') {
          // If it's a URL string, create or get image
          const image = await createOrGetImage({ url: portfolioImage })
          portfolioImageId = image?.id
        } else if (portfolioImage.id) {
          // If it's an Image object with an ID, use it
          portfolioImageId = portfolioImage.id
        } else if (portfolioImage.url) {
          // If it's an Image object with a URL, create or get image
          const image = await createOrGetImage({ url: portfolioImage.url })
          portfolioImageId = image?.id
        }

        if (portfolioImageId) {
          portfolioImageInserts.push({
            service_id: data.id,
            image_id: portfolioImageId,
            display_order: i,
          })
        }
      }

      if (portfolioImageInserts.length > 0) {
        await supabase
          .from('service_portfolio_images')
          .insert(portfolioImageInserts)
      }
    } else if (service.portfolioImages && service.portfolioImages.length > 0) {
      // Fallback: if portfolioImages (URLs) is provided, create images and link them
      const portfolioImageInserts = []
      for (let i = 0; i < service.portfolioImages.length; i++) {
        const imageUrl = service.portfolioImages[i]
        const image = await createOrGetImage({ url: imageUrl })
        if (image?.id) {
          portfolioImageInserts.push({
            service_id: data.id,
            image_id: image.id,
            display_order: i,
          })
        }
      }

      if (portfolioImageInserts.length > 0) {
        await supabase
          .from('service_portfolio_images')
          .insert(portfolioImageInserts)
      }
    }

    // Fetch related data
    const createdService = await getService(data.id)
    return createdService
  } catch (error) {
    console.error('Error in createService:', error)
    return null
  }
}

/**
 * Update a service
 */
export async function updateService(
  id: string,
  updates: Partial<Omit<Service, 'id' | 'created_at' | 'updated_at'>>
): Promise<Service | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.title !== undefined) updateData.title = updates.title
    if (updates.description !== undefined)
      updateData.description = updates.description
    if (updates.fullDescription !== undefined)
      updateData.full_description = updates.fullDescription
    if (updates.shortDescription !== undefined)
      updateData.short_description = updates.shortDescription
    if (updates.price !== undefined) updateData.price = updates.price
    if (updates.priceUnit !== undefined)
      updateData.price_unit = updates.priceUnit
    if (updates.rating !== undefined) updateData.rating = updates.rating
    if (updates.reviewCount !== undefined)
      updateData.review_count = updates.reviewCount
    if (updates.location !== undefined) updateData.location = updates.location
    if (updates.category_id !== undefined)
      updateData.category_id = updates.category_id
    if (updates.host_id !== undefined) updateData.host_id = updates.host_id
    if (updates.serviceType !== undefined)
      updateData.service_type = updates.serviceType
    if (updates.serviceLocation !== undefined)
      updateData.service_location = updates.serviceLocation
    if (updates.availability !== undefined)
      updateData.availability = updates.availability

    // Handle image_id
    if (updates.image_id !== undefined) {
      updateData.image_id = updates.image_id
    } else if (updates.image_url && !updates.image_id) {
      // If image URL is provided but not image_id, create or get image
      const image = await createOrGetImage({ url: updates.image_url })
      updateData.image_id = image?.id
      updateData.image = updates.image_url // Keep for backward compatibility
    } else if (updates.image_url !== undefined) {
      updateData.image = updates.image_url // Keep for backward compatibility
    }

    // Cancellation policy
    if (updates.cancellationPolicy !== undefined) {
      updateData.cancellation_policy_type =
        updates.cancellationPolicy.type
      updateData.cancellation_policy_description =
        updates.cancellationPolicy.description
      updateData.cancellation_policy_days_before =
        updates.cancellationPolicy.daysBefore
    }

    // Guest requirements
    if (updates.guestRequirements !== undefined) {
      updateData.guest_requirements_min_age =
        updates.guestRequirements.minAge
      updateData.guest_requirements_max_guests =
        updates.guestRequirements.maxGuests
      updateData.guest_requirements_description =
        updates.guestRequirements.description
    }

    // Accessibility
    if (updates.accessibility !== undefined) {
      updateData.accessibility_description =
        updates.accessibility.description
      updateData.accessibility_learn_more_link =
        updates.accessibility.learnMoreLink
    }

    // Location info
    if (updates.locationInfo !== undefined) {
      updateData.location_service_areas = updates.locationInfo.serviceAreas
        ? JSON.stringify(updates.locationInfo.serviceAreas)
        : null
      updateData.location_can_come_to_you =
        updates.locationInfo.canComeToYou || false
      updateData.location_can_come_to_me =
        updates.locationInfo.canComeToMe || false
      updateData.location_address = updates.locationInfo.address
      updateData.location_city = updates.locationInfo.city
      updateData.location_state = updates.locationInfo.state
      updateData.location_zip_code = updates.locationInfo.zipCode
    }

    // Portfolio images (deprecated, but kept for backward compatibility)
    if (updates.portfolioImages !== undefined) {
      updateData.portfolio_images = updates.portfolioImages
        ? JSON.stringify(updates.portfolioImages)
        : null
    }

    // Update service data
    const { error } = await supabase
      .from('services')
      .update(updateData)
      .eq('id', id)

    if (error) {
      console.error('Error updating service:', error)
      return null
    }

    // Handle portfolio images update (if provided as Image objects or URLs)
    if (updates.portfolio_images !== undefined) {
      // Delete existing portfolio images
      await supabase
        .from('service_portfolio_images')
        .delete()
        .eq('service_id', id)

      // Insert new portfolio images
      if (updates.portfolio_images.length > 0) {
        const portfolioImageInserts = []
        for (let i = 0; i < updates.portfolio_images.length; i++) {
          const portfolioImage = updates.portfolio_images[i]
          let portfolioImageId: string | undefined

          if (typeof portfolioImage === 'string') {
            // If it's a URL string, create or get image
            const image = await createOrGetImage({ url: portfolioImage })
            portfolioImageId = image?.id
          } else if (portfolioImage.id) {
            // If it's an Image object with an ID, use it
            portfolioImageId = portfolioImage.id
          } else if (portfolioImage.url) {
            // If it's an Image object with a URL, create or get image
            const image = await createOrGetImage({ url: portfolioImage.url })
            portfolioImageId = image?.id
          }

          if (portfolioImageId) {
            portfolioImageInserts.push({
              service_id: id,
              image_id: portfolioImageId,
              display_order: i,
            })
          }
        }

        if (portfolioImageInserts.length > 0) {
          await supabase
            .from('service_portfolio_images')
            .insert(portfolioImageInserts)
        }
      }
    } else if (updates.portfolioImages !== undefined) {
      // Fallback: if portfolioImages (URLs) is provided, update portfolio images
      // Delete existing portfolio images
      await supabase
        .from('service_portfolio_images')
        .delete()
        .eq('service_id', id)

      // Insert new portfolio images
      if (updates.portfolioImages.length > 0) {
        const portfolioImageInserts = []
        for (let i = 0; i < updates.portfolioImages.length; i++) {
          const imageUrl = updates.portfolioImages[i]
          const image = await createOrGetImage({ url: imageUrl })
          if (image?.id) {
            portfolioImageInserts.push({
              service_id: id,
              image_id: image.id,
              display_order: i,
            })
          }
        }

        if (portfolioImageInserts.length > 0) {
          await supabase
            .from('service_portfolio_images')
            .insert(portfolioImageInserts)
        }
      }
    }

    // Fetch updated service
    return getService(id)
  } catch (error) {
    console.error('Error in updateService:', error)
    return null
  }
}

/**
 * Delete a service
 */
export async function deleteService(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('services').delete().eq('id', id)

    if (error) {
      console.error('Error deleting service:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteService:', error)
    return false
  }
}

// ============================================================================
// SERVICE PACKAGE CRUD OPERATIONS
// ============================================================================

/**
 * Create a new service package
 */
export async function createServicePackage(
  packageData: Omit<ServicePackage, 'id' | 'created_at' | 'updated_at'>
): Promise<ServicePackage | null> {
  try {
    const supabase = await createClient()

    // If image URL is provided, create or get image
    let imageId: string | undefined = packageData.image_id
    if (packageData.image_url && !imageId) {
      const image = await createOrGetImage({ url: packageData.image_url })
      imageId = image?.id
    }

    const { data, error } = await supabase
      .from('service_packages')
      .insert({
        service_id: packageData.service_id,
        name: packageData.name,
        price: packageData.price,
        price_unit: packageData.priceUnit,
        duration: packageData.duration,
        description: packageData.description,
        image_id: imageId,
        image: packageData.image_url, // Keep for backward compatibility during migration
      })
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error creating service package:', error)
      return null
    }

    return {
      id: data.id,
      service_id: data.service_id,
      name: data.name,
      price: parseFloat(data.price),
      priceUnit: data.price_unit,
      duration: data.duration,
      description: data.description,
      image_id: data.image_id,
      image: data.image
        ? {
            id: data.image.id,
            url: data.image.url,
            alt_text: data.image.alt_text,
            width: data.image.width,
            height: data.image.height,
            size_bytes: data.image.size_bytes,
            mime_type: data.image.mime_type,
            created_at: data.image.created_at,
            updated_at: data.image.updated_at,
          }
        : undefined,
      image_url: data.image?.url || data.image, // For backward compatibility
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createServicePackage:', error)
    return null
  }
}

/**
 * Update a service package
 */
export async function updateServicePackage(
  id: string,
  updates: Partial<
    Omit<ServicePackage, 'id' | 'created_at' | 'updated_at'>
  >
): Promise<ServicePackage | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.service_id !== undefined)
      updateData.service_id = updates.service_id
    if (updates.name !== undefined) updateData.name = updates.name
    if (updates.price !== undefined) updateData.price = updates.price
    if (updates.priceUnit !== undefined)
      updateData.price_unit = updates.priceUnit
    if (updates.duration !== undefined) updateData.duration = updates.duration
    if (updates.description !== undefined)
      updateData.description = updates.description

    // Handle image_id
    if (updates.image_id !== undefined) {
      updateData.image_id = updates.image_id
    } else if (updates.image_url && !updates.image_id) {
      // If image URL is provided but not image_id, create or get image
      const image = await createOrGetImage({ url: updates.image_url })
      updateData.image_id = image?.id
      updateData.image = updates.image_url // Keep for backward compatibility
    } else if (updates.image_url !== undefined) {
      updateData.image = updates.image_url // Keep for backward compatibility
    }

    const { data, error } = await supabase
      .from('service_packages')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error updating service package:', error)
      return null
    }

    return {
      id: data.id,
      service_id: data.service_id,
      name: data.name,
      price: parseFloat(data.price),
      priceUnit: data.price_unit,
      duration: data.duration,
      description: data.description,
      image_id: data.image_id,
      image: data.image
        ? {
            id: data.image.id,
            url: data.image.url,
            alt_text: data.image.alt_text,
            width: data.image.width,
            height: data.image.height,
            size_bytes: data.image.size_bytes,
            mime_type: data.image.mime_type,
            created_at: data.image.created_at,
            updated_at: data.image.updated_at,
          }
        : undefined,
      image_url: data.image?.url || data.image, // For backward compatibility
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateServicePackage:', error)
    return null
  }
}

/**
 * Delete a service package
 */
export async function deleteServicePackage(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('service_packages')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting service package:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteServicePackage:', error)
    return false
  }
}

// ============================================================================
// QUALIFICATION CRUD OPERATIONS
// ============================================================================

/**
 * Create a new qualification
 */
export async function createQualification(
  qualification: Omit<Qualification, 'id' | 'created_at' | 'updated_at'>
): Promise<Qualification | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('qualifications')
      .insert({
        host_id: qualification.host_id,
        title: qualification.title,
        description: qualification.description,
        icon: qualification.icon,
        type: qualification.type,
      })
      .select()
      .single()

    if (error || !data) {
      console.error('Error creating qualification:', error)
      return null
    }

    return {
      id: data.id,
      host_id: data.host_id,
      title: data.title,
      description: data.description,
      icon: data.icon,
      type: data.type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createQualification:', error)
    return null
  }
}

/**
 * Update a qualification
 */
export async function updateQualification(
  id: string,
  updates: Partial<Omit<Qualification, 'id' | 'created_at' | 'updated_at'>>
): Promise<Qualification | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.host_id !== undefined) updateData.host_id = updates.host_id
    if (updates.title !== undefined) updateData.title = updates.title
    if (updates.description !== undefined)
      updateData.description = updates.description
    if (updates.icon !== undefined) updateData.icon = updates.icon
    if (updates.type !== undefined) updateData.type = updates.type

    const { data, error } = await supabase
      .from('qualifications')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error || !data) {
      console.error('Error updating qualification:', error)
      return null
    }

    return {
      id: data.id,
      host_id: data.host_id,
      title: data.title,
      description: data.description,
      icon: data.icon,
      type: data.type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateQualification:', error)
    return null
  }
}

/**
 * Delete a qualification
 */
export async function deleteQualification(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase
      .from('qualifications')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Error deleting qualification:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteQualification:', error)
    return false
  }
}

// ============================================================================
// REVIEW CRUD OPERATIONS
// ============================================================================

/**
 * Create a new review
 */
export async function createReview(
  review: Omit<Review, 'id' | 'created_at' | 'updated_at'>
): Promise<Review | null> {
  try {
    const supabase = await createClient()

    // If author avatar URL is provided, create or get image
    let authorAvatarImageId: string | undefined = review.author_avatar_image_id
    if (review.authorAvatar && !authorAvatarImageId) {
      const avatarImage = await createOrGetImage({ url: review.authorAvatar })
      authorAvatarImageId = avatarImage?.id
    }

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        service_id: review.service_id,
        author: review.author,
        author_avatar_image_id: authorAvatarImageId,
        author_avatar: review.authorAvatar, // Keep for backward compatibility during migration
        author_location: review.authorLocation,
        rating: review.rating,
        date: review.date,
        text: review.text,
        user_id: review.user_id,
        customer_id: review.customer_id, // Deprecated - keep for backward compatibility
      })
      .select(`
        *,
        user:users(id, first_name, last_name, email, phone, location, created_at, updated_at),
        author_avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error creating review:', error)
      return null
    }

    return {
      id: data.id,
      service_id: data.service_id,
      author: data.author,
      author_avatar_image_id: data.author_avatar_image_id,
      author_avatar_image: data.author_avatar_image
        ? {
            id: data.author_avatar_image.id,
            url: data.author_avatar_image.url,
            alt_text: data.author_avatar_image.alt_text,
            width: data.author_avatar_image.width,
            height: data.author_avatar_image.height,
            size_bytes: data.author_avatar_image.size_bytes,
            mime_type: data.author_avatar_image.mime_type,
            created_at: data.author_avatar_image.created_at,
            updated_at: data.author_avatar_image.updated_at,
          }
        : undefined,
      authorAvatar: data.author_avatar_image?.url || data.author_avatar, // For backward compatibility
      authorLocation: data.author_location,
      rating: data.rating,
      date: data.date,
      text: data.text,
      user_id: data.user_id,
      user: data.user
        ? {
            id: data.user.id,
            first_name: data.user.first_name,
            last_name: data.user.last_name,
            email: data.user.email,
            phone: data.user.phone,
            location: data.user.location,
            created_at: data.user.created_at,
            updated_at: data.user.updated_at,
          }
        : undefined,
      customer_id: data.customer_id, // Deprecated
      host_reply: data.host_reply,
      host_reply_date: data.host_reply_date,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createReview:', error)
    return null
  }
}

/**
 * Update a review
 */
export async function updateReview(
  id: string,
  updates: Partial<Omit<Review, 'id' | 'created_at' | 'updated_at'>>
): Promise<Review | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.service_id !== undefined)
      updateData.service_id = updates.service_id
    if (updates.author !== undefined) updateData.author = updates.author
    if (updates.authorLocation !== undefined)
      updateData.author_location = updates.authorLocation
    if (updates.rating !== undefined) updateData.rating = updates.rating
    if (updates.date !== undefined) updateData.date = updates.date
    if (updates.text !== undefined) updateData.text = updates.text
    if (updates.user_id !== undefined) updateData.user_id = updates.user_id
    if (updates.customer_id !== undefined) updateData.customer_id = updates.customer_id // Deprecated
    if (updates.host_reply !== undefined) {
      updateData.host_reply = updates.host_reply
      updateData.host_reply_date = new Date().toISOString()
    }

    // Handle author_avatar_image_id
    if (updates.author_avatar_image_id !== undefined) {
      updateData.author_avatar_image_id = updates.author_avatar_image_id
    } else if (updates.authorAvatar && !updates.author_avatar_image_id) {
      // If avatar URL is provided but not avatar_image_id, create or get image
      const avatarImage = await createOrGetImage({ url: updates.authorAvatar })
      updateData.author_avatar_image_id = avatarImage?.id
      updateData.author_avatar = updates.authorAvatar // Keep for backward compatibility
    } else if (updates.authorAvatar !== undefined) {
      updateData.author_avatar = updates.authorAvatar // Keep for backward compatibility
    }

    const { data, error } = await supabase
      .from('reviews')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        user:users(id, first_name, last_name, email, phone, location, created_at, updated_at),
        author_avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error updating review:', error)
      return null
    }

    return {
      id: data.id,
      service_id: data.service_id,
      author: data.author,
      author_avatar_image_id: data.author_avatar_image_id,
      author_avatar_image: data.author_avatar_image
        ? {
            id: data.author_avatar_image.id,
            url: data.author_avatar_image.url,
            alt_text: data.author_avatar_image.alt_text,
            width: data.author_avatar_image.width,
            height: data.author_avatar_image.height,
            size_bytes: data.author_avatar_image.size_bytes,
            mime_type: data.author_avatar_image.mime_type,
            created_at: data.author_avatar_image.created_at,
            updated_at: data.author_avatar_image.updated_at,
          }
        : undefined,
      authorAvatar: data.author_avatar_image?.url || data.author_avatar, // For backward compatibility
      authorLocation: data.author_location,
      rating: data.rating,
      date: data.date,
      text: data.text,
      user_id: data.user_id,
      user: data.user
        ? {
            id: data.user.id,
            first_name: data.user.first_name,
            last_name: data.user.last_name,
            email: data.user.email,
            phone: data.user.phone,
            location: data.user.location,
            created_at: data.user.created_at,
            updated_at: data.user.updated_at,
          }
        : undefined,
      customer_id: data.customer_id, // Deprecated
      host_reply: data.host_reply,
      host_reply_date: data.host_reply_date,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateReview:', error)
    return null
  }
}

/**
 * Add or update a host reply to a review
 */
export async function addHostReply(
  reviewId: string,
  hostReply: string
): Promise<Review | null> {
  try {
    return await updateReview(reviewId, {
      host_reply: hostReply,
    })
  } catch (error) {
    console.error('Error in addHostReply:', error)
    return null
  }
}

/**
 * Delete a review
 */
export async function deleteReview(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('reviews').delete().eq('id', id)

    if (error) {
      console.error('Error deleting review:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteReview:', error)
    return false
  }
}

// ============================================================================
// IMAGE CRUD OPERATIONS
// ============================================================================

/**
 * Create a new image
 */
export async function createImage(
  image: Omit<Image, 'id' | 'created_at' | 'updated_at'>
): Promise<Image | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('images')
      .insert({
        url: image.url,
        alt_text: image.alt_text,
        width: image.width,
        height: image.height,
        size_bytes: image.size_bytes,
        mime_type: image.mime_type,
      })
      .select()
      .single()

    if (error || !data) {
      console.error('Error creating image:', error)
      return null
    }

    return {
      id: data.id,
      url: data.url,
      alt_text: data.alt_text,
      width: data.width,
      height: data.height,
      size_bytes: data.size_bytes,
      mime_type: data.mime_type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createImage:', error)
    return null
  }
}

/**
 * Get an image by ID
 */
export async function getImage(id: string): Promise<Image | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('images')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      console.error('Error fetching image:', error)
      return null
    }

    return {
      id: data.id,
      url: data.url,
      alt_text: data.alt_text,
      width: data.width,
      height: data.height,
      size_bytes: data.size_bytes,
      mime_type: data.mime_type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getImage:', error)
    return null
  }
}

/**
 * Get an image by URL (useful for checking if image already exists)
 */
export async function getImageByUrl(url: string): Promise<Image | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('images')
      .select('*')
      .eq('url', url)
      .single()

    if (error || !data) {
      return null
    }

    return {
      id: data.id,
      url: data.url,
      alt_text: data.alt_text,
      width: data.width,
      height: data.height,
      size_bytes: data.size_bytes,
      mime_type: data.mime_type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    return null
  }
}

/**
 * Create or get image by URL (useful for avoiding duplicates)
 */
export async function createOrGetImage(
  image: Omit<Image, 'id' | 'created_at' | 'updated_at'>
): Promise<Image | null> {
  try {
    // First, try to get existing image by URL
    const existingImage = await getImageByUrl(image.url)
    if (existingImage) {
      return existingImage
    }

    // If not found, create new image
    return await createImage(image)
  } catch (error) {
    console.error('Error in createOrGetImage:', error)
    return null
  }
}

/**
 * Update an image
 */
export async function updateImage(
  id: string,
  updates: Partial<Omit<Image, 'id' | 'created_at' | 'updated_at'>>
): Promise<Image | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.url !== undefined) updateData.url = updates.url
    if (updates.alt_text !== undefined) updateData.alt_text = updates.alt_text
    if (updates.width !== undefined) updateData.width = updates.width
    if (updates.height !== undefined) updateData.height = updates.height
    if (updates.size_bytes !== undefined) updateData.size_bytes = updates.size_bytes
    if (updates.mime_type !== undefined) updateData.mime_type = updates.mime_type

    const { data, error } = await supabase
      .from('images')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error || !data) {
      console.error('Error updating image:', error)
      return null
    }

    return {
      id: data.id,
      url: data.url,
      alt_text: data.alt_text,
      width: data.width,
      height: data.height,
      size_bytes: data.size_bytes,
      mime_type: data.mime_type,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateImage:', error)
    return null
  }
}

/**
 * Delete an image
 */
export async function deleteImage(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('images').delete().eq('id', id)

    if (error) {
      console.error('Error deleting image:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteImage:', error)
    return false
  }
}

// ============================================================================
// USER CRUD OPERATIONS
// ============================================================================

/**
 * Create a new user (must have corresponding auth.users entry)
 */
export async function createUser(
  user: Omit<User, 'created_at' | 'updated_at'>
): Promise<User | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('users')
      .insert({
        id: user.id, // Must match auth.users.id
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        location: user.location,
      })
      .select()
      .single()

    if (error || !data) {
      console.error('Error creating user:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      location: data.location,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createUser:', error)
    return null
  }
}

/**
 * Get a user by ID
 */
export async function getUser(id: string): Promise<User | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      console.error('Error fetching user:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      location: data.location,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getUser:', error)
    return null
  }
}

/**
 * Get a user by email
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single()

    if (error || !data) {
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      location: data.location,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    return null
  }
}

/**
 * Update a user
 */
export async function updateUser(
  id: string,
  updates: Partial<Omit<User, 'id' | 'created_at' | 'updated_at'>>
): Promise<User | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.first_name !== undefined) updateData.first_name = updates.first_name
    if (updates.last_name !== undefined) updateData.last_name = updates.last_name
    if (updates.email !== undefined) updateData.email = updates.email
    if (updates.phone !== undefined) updateData.phone = updates.phone
    if (updates.location !== undefined) updateData.location = updates.location

    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error || !data) {
      console.error('Error updating user:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      phone: data.phone,
      location: data.location,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateUser:', error)
    return null
  }
}

/**
 * Delete a user (cascade will delete from auth.users)
 */
export async function deleteUser(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('users').delete().eq('id', id)

    if (error) {
      console.error('Error deleting user:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteUser:', error)
    return false
  }
}

// ============================================================================
// PROFILE CRUD OPERATIONS
// ============================================================================

/**
 * Create a new profile
 */
export async function createProfile(
  profile: Omit<Profile, 'id' | 'created_at' | 'updated_at'>
): Promise<Profile | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        user_id: profile.user_id,
        avatar_image_id: profile.avatar_image_id,
        bio: profile.bio,
        role: profile.role,
        profile_link: profile.profile_link,
      })
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error creating profile:', error)
      return null
    }

    return {
      id: data.id,
      user_id: data.user_id,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      bio: data.bio,
      role: data.role,
      profile_link: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createProfile:', error)
    return null
  }
}

/**
 * Get a profile by ID
 */
export async function getProfile(id: string): Promise<Profile | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('id', id)
      .single()

    if (error || !data) {
      console.error('Error fetching profile:', error)
      return null
    }

    return {
      id: data.id,
      user_id: data.user_id,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      bio: data.bio,
      role: data.role,
      profile_link: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getProfile:', error)
    return null
  }
}

/**
 * Get a profile by user_id
 */
export async function getProfileByUserId(userId: string): Promise<Profile | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      return null
    }

    return {
      id: data.id,
      user_id: data.user_id,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      bio: data.bio,
      role: data.role,
      profile_link: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    return null
  }
}

/**
 * Update a profile
 */
export async function updateProfile(
  id: string,
  updates: Partial<Omit<Profile, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
): Promise<Profile | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.avatar_image_id !== undefined) updateData.avatar_image_id = updates.avatar_image_id
    if (updates.bio !== undefined) updateData.bio = updates.bio
    if (updates.role !== undefined) updateData.role = updates.role
    if (updates.profile_link !== undefined) updateData.profile_link = updates.profile_link

    const { data, error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .single()

    if (error || !data) {
      console.error('Error updating profile:', error)
      return null
    }

    return {
      id: data.id,
      user_id: data.user_id,
      avatar_image_id: data.avatar_image_id,
      avatar_image: data.avatar_image
        ? {
            id: data.avatar_image.id,
            url: data.avatar_image.url,
            alt_text: data.avatar_image.alt_text,
            width: data.avatar_image.width,
            height: data.avatar_image.height,
            size_bytes: data.avatar_image.size_bytes,
            mime_type: data.avatar_image.mime_type,
            created_at: data.avatar_image.created_at,
            updated_at: data.avatar_image.updated_at,
          }
        : undefined,
      bio: data.bio,
      role: data.role,
      profile_link: data.profile_link,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateProfile:', error)
    return null
  }
}

/**
 * Delete a profile
 */
export async function deleteProfile(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('profiles').delete().eq('id', id)

    if (error) {
      console.error('Error deleting profile:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteProfile:', error)
    return false
  }
}

// ============================================================================
// CUSTOMER CRUD OPERATIONS
// ============================================================================

/**
 * Create a new customer
 */
export async function createCustomer(
  customer: {
    first_name: string
    last_name: string
    email: string
    avatar?: string | null
    location?: string | null
    phone?: string | null
  }
): Promise<any | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('customers')
      .insert({
        first_name: customer.first_name,
        last_name: customer.last_name,
        email: customer.email,
        avatar: customer.avatar,
        location: customer.location,
        phone: customer.phone,
      })
      .select()
      .single()

    if (error || !data) {
      console.error('Error creating customer:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      avatar: data.avatar,
      location: data.location,
      phone: data.phone,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in createCustomer:', error)
    return null
  }
}

/**
 * Get all customers
 */
export async function getCustomers(): Promise<any[]> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.from('customers').select('*').order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching customers:', error)
      return []
    }

    return (
      data?.map((customer) => ({
        id: customer.id,
        first_name: customer.first_name,
        last_name: customer.last_name,
        email: customer.email,
        avatar: customer.avatar,
        location: customer.location,
        phone: customer.phone,
        created_at: customer.created_at,
        updated_at: customer.updated_at,
      })) || []
    )
  } catch (error) {
    console.error('Error in getCustomers:', error)
    return []
  }
}

/**
 * Get a customer by ID
 */
export async function getCustomerById(id: string): Promise<any | null> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase.from('customers').select('*').eq('id', id).single()

    if (error || !data) {
      console.error('Error fetching customer:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      avatar: data.avatar,
      location: data.location,
      phone: data.phone,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in getCustomerById:', error)
    return null
  }
}

/**
 * Update a customer
 */
export async function updateCustomer(
  id: string,
  updates: {
    first_name?: string
    last_name?: string
    email?: string
    avatar?: string | null
    location?: string | null
    phone?: string | null
  }
): Promise<any | null> {
  try {
    const supabase = await createClient()

    const updateData: any = {}
    if (updates.first_name !== undefined) updateData.first_name = updates.first_name
    if (updates.last_name !== undefined) updateData.last_name = updates.last_name
    if (updates.email !== undefined) updateData.email = updates.email
    if (updates.avatar !== undefined) updateData.avatar = updates.avatar
    if (updates.location !== undefined) updateData.location = updates.location
    if (updates.phone !== undefined) updateData.phone = updates.phone

    const { data, error } = await supabase
      .from('customers')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error || !data) {
      console.error('Error updating customer:', error)
      return null
    }

    return {
      id: data.id,
      first_name: data.first_name,
      last_name: data.last_name,
      email: data.email,
      avatar: data.avatar,
      location: data.location,
      phone: data.phone,
      created_at: data.created_at,
      updated_at: data.updated_at,
    }
  } catch (error) {
    console.error('Error in updateCustomer:', error)
    return null
  }
}

/**
 * Delete a customer
 */
export async function deleteCustomer(id: string): Promise<boolean> {
  try {
    const supabase = await createClient()

    const { error } = await supabase.from('customers').delete().eq('id', id)

    if (error) {
      console.error('Error deleting customer:', error)
      return false
    }

    return true
  } catch (error) {
    console.error('Error in deleteCustomer:', error)
    return false
  }
}

