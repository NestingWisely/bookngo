import { createClient } from './server'
import {
  type Service,
  type Category,
  type ServicePackage,
  type Qualification,
  type Review,
  type User,
  type Profile,
  type Image,
  type CancellationPolicy,
  type GuestRequirements,
  type AccessibilityInfo,
  type LocationInfo,
} from '@/types'

/**
 * Transform database row to Image type
 */
function transformImage(row: any): Image {
  return {
    id: row.id,
    url: row.url,
    alt_text: row.alt_text,
    width: row.width,
    height: row.height,
    size_bytes: row.size_bytes,
    mime_type: row.mime_type,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to User type
 */
function transformUser(row: any): User {
  // Handle avatar_url from avatar_image_id
  // If images join exists, use that URL, otherwise avatar_url will be undefined
  // The application should fetch the image URL separately if avatar_image_id exists
  let avatar_url: string | undefined = undefined
  
  // Priority: 1) Use existing avatar_url if already set (from profile fetch)
  // 2) Use images join if available
  // 3) Fallback to avatar_url field
  if (row.avatar_url) {
    // avatar_url is already set (e.g., from profile fetch) - use it
    avatar_url = row.avatar_url
  } else if (row.images && Array.isArray(row.images) && row.images.length > 0) {
    avatar_url = row.images[0].url
  } else if (row.images && row.images.url) {
    avatar_url = row.images.url
  }
  
  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    avatar_url,
    role: row.role,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to Profile type
 */
function transformProfile(row: any): Profile {
  return {
    id: row.id,
    user_id: row.user_id,
    avatar_image_id: row.avatar_image_id,
    avatar_image: row.avatar_image ? transformImage(row.avatar_image) : undefined,
    cover_image_id: row.cover_image_id,
    cover_image: row.cover_image ? transformImage(row.cover_image) : undefined,
    bio: row.bio,
    role: row.role,
    profile_link: row.profile_link,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to Category type
 */
function transformCategory(row: any): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    image_id: row.image_id,
    image: row.image ? transformImage(row.image) : undefined,
    image_url: row.image?.url || row.image_url, // For backward compatibility
    count: row.count,
    status: row.status,
    description: row.description,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

// transformHost removed - use transformUser instead

/**
 * Transform database row to Service type
 */
function transformService(row: any): Service {
  const service: Service = {
    id: row.id,
    title: row.title,
    description: row.description,
    fullDescription: row.full_description,
    shortDescription: row.short_description,
    image_id: row.image_id,
    image: row.image ? transformImage(row.image) : undefined,
    image_url: row.image?.url || row.image_url, // For backward compatibility
    price: parseFloat(row.price),
    priceUnit: row.price_unit,
    rating: row.rating ? parseFloat(row.rating) : undefined,
    reviewCount: row.review_count || 0,
    location: row.location,
    category_id: row.category_id,
    serviceType: row.service_type,
    serviceLocation: row.service_location,
    availability: row.availability,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }

  // Add cancellation policy if exists
  if (
    row.cancellation_policy_type ||
    row.cancellation_policy_description ||
    row.cancellation_policy_days_before
  ) {
    service.cancellationPolicy = {
      type: row.cancellation_policy_type || 'custom',
      description: row.cancellation_policy_description,
      daysBefore: row.cancellation_policy_days_before,
    }
  }

  // Add guest requirements if exists
  if (
    row.guest_requirements_min_age ||
    row.guest_requirements_max_guests ||
    row.guest_requirements_description
  ) {
    service.guestRequirements = {
      minAge: row.guest_requirements_min_age,
      maxGuests: row.guest_requirements_max_guests,
      description: row.guest_requirements_description,
    }
  }

  // Add accessibility info if exists
  if (
    row.accessibility_description ||
    row.accessibility_learn_more_link
  ) {
    service.accessibility = {
      description: row.accessibility_description,
      learnMoreLink: row.accessibility_learn_more_link,
    }
  }

  // Add location info if exists
  if (
    row.location_service_areas ||
    row.location_can_come_to_you ||
    row.location_can_come_to_me ||
    row.location_address
  ) {
    let serviceAreas: string[] | undefined
    if (row.location_service_areas) {
      try {
        serviceAreas = Array.isArray(row.location_service_areas)
          ? row.location_service_areas
          : typeof row.location_service_areas === 'string'
          ? JSON.parse(row.location_service_areas)
          : undefined
      } catch {
        serviceAreas = undefined
      }
    }

    service.locationInfo = {
      serviceAreas,
      canComeToYou: row.location_can_come_to_you || false,
      canComeToMe: row.location_can_come_to_me || false,
      address: row.location_address,
      city: row.location_city,
      state: row.location_state,
      zipCode: row.location_zip_code,
    }
  }

  // Portfolio images are now fetched separately from service_portfolio_images table
  // This will be handled in getService function

  // Add user if exists (replaces host)
  if (row.user) {
    service.user = transformUser(row.user)
  }
  
  // Add user_id if exists
  if (row.user_id) {
    service.user_id = row.user_id
  }

  // Add category if exists
  if (row.category) {
    service.category = transformCategory(row.category)
  }

  return service
}


/**
 * Transform database row to ServicePackage type
 */
function transformServicePackage(row: any): ServicePackage {
  return {
    id: row.id,
    service_id: row.service_id,
    name: row.name,
    price: parseFloat(row.price),
    priceUnit: row.price_unit,
    duration: row.duration,
    description: row.description,
    image_id: row.image_id,
    image: row.image ? transformImage(row.image) : undefined,
    image_url: row.image?.url || row.image_url, // For backward compatibility
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to Qualification type
 */
function transformQualification(row: any): Qualification {
  return {
    id: row.id,
    user_id: row.user_id, // Changed from host_id
    title: row.title,
    description: row.description,
    icon: row.icon,
    type: row.type,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

// transformCustomer removed - use transformUser instead

/**
 * Transform database row to Review type
 */
function transformReview(row: any): Review {
  // Use user's name as fallback if author is missing
  let author = row.author
  if (!author && row.user) {
    const user = Array.isArray(row.user) ? row.user[0] : row.user
    if (user?.first_name && user?.last_name) {
      author = `${user.first_name} ${user.last_name}`
    } else if (user?.first_name) {
      author = user.first_name
    } else if (user?.email) {
      author = user.email.split('@')[0] // Use email username as fallback
    }
  }
  // Final fallback
  if (!author) {
    author = 'Anonymous'
  }

  return {
    id: row.id,
    service_id: row.service_id,
    author,
    author_avatar_image_id: row.author_avatar_image_id,
    author_avatar_image: row.author_avatar_image ? transformImage(row.author_avatar_image) : undefined,
    authorAvatar: row.author_avatar_image?.url || row.author_avatar, // For backward compatibility
    authorLocation: row.author_location,
    rating: row.rating,
    date: row.date,
    text: row.text,
    user_id: row.user_id, // Single source of truth
    user: row.user ? transformUser(row.user) : undefined,
    host_reply: row.host_reply,
    host_reply_date: row.host_reply_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Fetch a service by ID with all related data
 */
export async function getService(id: string): Promise<Service | null> {
  try {
    const supabase = await createClient()

    // Fetch service with joins using actual foreign key relationships from Supabase
    // Foreign keys: image_id → images.id, category_id → categories.id, user_id → users.id
    const { data: serviceData, error: serviceError } = await supabase
      .from('services')
      .select(`
        *,
        images!services_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
        categories!services_category_id_fkey(*, images!categories_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
        users!services_user_id_fkey(id, first_name, last_name, email, phone, location, avatar_image_id, created_at, updated_at)
      `)
      .eq('id', id)
      .single()

    if (serviceError || !serviceData) {
      // PGRST116 means "not found" (0 rows) - this is expected, not an error
      if (serviceError?.code !== 'PGRST116') {
        console.error('Error fetching service:', {
          error: serviceError,
          message: serviceError?.message,
          code: serviceError?.code,
          details: serviceError?.details,
          hint: serviceError?.hint,
          serviceId: id
        })
      }
      return null
    }

    // Fallback: If joins didn't work, fetch related data separately
    // This ensures we always have the data even if PostgREST joins fail
    if (serviceData) {
      // Fetch image if not included in join
      if (!serviceData.images && serviceData.image_id) {
        const { data: imageData } = await supabase
          .from('images')
          .select('*')
          .eq('id', serviceData.image_id)
          .single()
        if (imageData) {
          serviceData.images = imageData
        }
      }
      // Map images to image (singular) for transformService
      if (serviceData.images && !serviceData.image) {
        serviceData.image = Array.isArray(serviceData.images) ? serviceData.images[0] : serviceData.images
      }

      // Fetch category if not included in join
      if (!serviceData.categories && serviceData.category_id) {
        const { data: categoryData } = await supabase
          .from('categories')
          .select('*')
          .eq('id', serviceData.category_id)
          .single()
        if (categoryData) {
          serviceData.categories = categoryData
        }
      }
      // Map categories to category (singular) for transformService
      if (serviceData.categories && !serviceData.category) {
        serviceData.category = Array.isArray(serviceData.categories) ? serviceData.categories[0] : serviceData.categories
      }

      // Fetch user if not included in join
      if (!serviceData.users && serviceData.user_id) {
        const { data: userData } = await supabase
          .from('users')
          .select('id, first_name, last_name, email, role, created_at, updated_at')
          .eq('id', serviceData.user_id)
          .single()
        if (userData) {
          serviceData.users = userData
        }
      }
      
      // Always fetch profile to get avatar_url, regardless of whether user join worked
      if (serviceData.user_id) {
        let avatar_url: string | undefined = undefined
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select(`
            avatar_image_id,
            avatar_image:images!profiles_avatar_image_id_fkey(url)
          `)
          .eq('user_id', serviceData.user_id)
          .single()
        
        // PGRST116 means "not found" (0 rows) - this is expected if profile doesn't exist
        if (!profileError || profileError.code === 'PGRST116') {
          if (profile?.avatar_image) {
            // avatar_image is a single object when using explicit foreign key
            // Handle both object and array cases
            const avatarImage = Array.isArray(profile.avatar_image) 
              ? profile.avatar_image[0] 
              : profile.avatar_image
            if (avatarImage?.url) {
              avatar_url = avatarImage.url
            }
          }
          
          // Fallback: fetch directly if join didn't work or avatar_image is null
          if (!avatar_url && profile?.avatar_image_id) {
            const { data: avatarImageData, error: imageError } = await supabase
              .from('images')
              .select('url')
              .eq('id', profile.avatar_image_id)
              .single()
            if (!imageError && avatarImageData?.url) {
              avatar_url = avatarImageData.url
            }
          }
        } else if (profileError.code !== 'PGRST116') {
          // Log non-404 errors for debugging
          console.error('Error fetching profile for service provider avatar:', profileError)
        }
        
        // Add avatar_url to user data if we have it
        if (avatar_url && serviceData.users) {
          const userData = Array.isArray(serviceData.users) ? serviceData.users[0] : serviceData.users
          if (userData) {
            userData.avatar_url = avatar_url
            // Update the users object
            if (Array.isArray(serviceData.users)) {
              serviceData.users[0] = userData
            } else {
              serviceData.users = userData
            }
          }
        }
      }
      
      // Map users to user (singular) for transformService
      if (serviceData.users && !serviceData.user) {
        const userData = Array.isArray(serviceData.users) ? serviceData.users[0] : serviceData.users
        serviceData.user = userData
      }
    }

    const service = transformService(serviceData)

    // Fetch portfolio images from service_portfolio_images table using actual foreign key from Supabase
    const { data: portfolioImagesData, error: portfolioImagesError } = await supabase
      .from('service_portfolio_images')
      .select(`
        image_id,
        display_order,
        images!service_portfolio_images_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('display_order', { ascending: true })

    if (!portfolioImagesError && portfolioImagesData) {
      service.portfolio_images = portfolioImagesData
        .map(item => {
          // Handle images (plural) from PostgREST
          const imageData = Array.isArray(item.images) ? item.images[0] : item.images
          return imageData ? transformImage(imageData) : null
        })
        .filter((img): img is Image => img !== null)
      // For backward compatibility, also set portfolioImages as URLs
      service.portfolioImages = service.portfolio_images.map(img => img.url)
    }

    // Fetch service packages (with images) using actual foreign key from Supabase
    const { data: packagesData, error: packagesError } = await supabase
      .from('service_packages')
      .select(`
        *,
        images!service_packages_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('price', { ascending: true })

    if (!packagesError && packagesData) {
      // Map images (plural) to image (singular) for transformServicePackage
      const packagesWithImage = packagesData.map(pkg => ({
        ...pkg,
        image: pkg.image || (Array.isArray(pkg.images) ? pkg.images[0] : pkg.images)
      }))
      service.packages = packagesWithImage.map(transformServicePackage)
    }

    // Fetch qualifications if user exists
    if (service.user_id) {
      const { data: qualificationsData, error: qualificationsError } =
        await supabase
          .from('qualifications')
          .select('*')
          .eq('user_id', service.user_id)
          .order('type', { ascending: true })

      if (!qualificationsError && qualificationsData) {
        service.qualifications = qualificationsData.map(transformQualification)
      }
    }

    // Fetch reviews (with user and avatar image) using actual foreign keys from Supabase
    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select(`
        *,
        users!reviews_user_id_fkey(id, first_name, last_name, email, phone, location, created_at, updated_at),
        images!reviews_author_avatar_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('created_at', { ascending: false })

    if (!reviewsError && reviewsData) {
      // Map users/images (plural) to user/image (singular) for transformReview
      const reviewsWithMappedData = reviewsData.map(review => ({
        ...review,
        user: review.user || (Array.isArray(review.users) ? review.users[0] : review.users),
        author_avatar_image: review.author_avatar_image || (Array.isArray(review.images) ? review.images[0] : review.images)
      }))
      service.reviews = reviewsWithMappedData.map(transformReview)
      // Update review count
      service.reviewCount = reviewsData.length
      // Calculate average rating
      if (reviewsData.length > 0) {
        const totalRating = reviewsData.reduce(
          (sum, review) => sum + review.rating,
          0
        )
        service.rating = totalRating / reviewsData.length
      }
    }

    return service
  } catch (error) {
    console.error('Error in getService:', error)
    return null
  }
}

/**
 * Fetch services, optionally filtered by category
 */
export async function getServices(
  categoryId?: string
): Promise<Service[]> {
  try {
    const supabase = await createClient()

    // Build query with image joins using actual foreign key relationships from Supabase
    let query = supabase
      .from('services')
      .select(`
        *,
        images!services_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
        categories!services_category_id_fkey(*, images!categories_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
        users!services_user_id_fkey(id, first_name, last_name, email, phone, location, avatar_image_id, created_at, updated_at)
      `)
      .order('created_at', { ascending: false })

    if (categoryId) {
      query = query.eq('category_id', categoryId)
    }

    const { data: servicesData, error: servicesError } = await query

    if (servicesError) {
      console.error('Error fetching services:', JSON.stringify(servicesError, null, 2))
      console.error('Error details:', {
        message: servicesError.message,
        code: servicesError.code,
        details: servicesError.details,
        hint: servicesError.hint
      })
      return []
    }

    if (!servicesData) {
      console.error('No services data returned')
      return []
    }

    // Map plural forms (images, categories, users) to singular (image, category, user) for transformService
    const servicesWithMappedData = servicesData.map(service => {
      // Handle images: check if images array exists and has items
      let image = service.image
      if (!image && service.images) {
        if (Array.isArray(service.images) && service.images.length > 0) {
          image = service.images[0]
        } else if (!Array.isArray(service.images)) {
          image = service.images
        }
      }

      // Handle categories
      let category = service.category
      if (!category && service.categories) {
        if (Array.isArray(service.categories) && service.categories.length > 0) {
          category = service.categories[0]
        } else if (!Array.isArray(service.categories)) {
          category = service.categories
        }
      }

      // Handle users
      let user = service.user
      if (!user && service.users) {
        if (Array.isArray(service.users) && service.users.length > 0) {
          user = service.users[0]
        } else if (!Array.isArray(service.users)) {
          user = service.users
        }
      }

      return {
        ...service,
        image,
        category,
        user,
      }
    })

    // Fetch avatar URLs for all users that have avatar_image_id but no avatar_url
    const usersNeedingAvatars = servicesWithMappedData
      .map(s => s.user)
      .filter((u): u is any => u && u.avatar_image_id && !u.avatar_url)
    
    if (usersNeedingAvatars.length > 0) {
      const avatarImageIds = [...new Set(usersNeedingAvatars.map(u => u.avatar_image_id))]
      const { data: avatarImages } = await supabase
        .from('images')
        .select('id, url')
        .in('id', avatarImageIds)
      
      if (avatarImages) {
        const avatarMap = new Map(avatarImages.map(img => [img.id, img.url]))
        // Update users with avatar URLs
        servicesWithMappedData.forEach(service => {
          if (service.user && service.user.avatar_image_id && !service.user.avatar_url) {
            const avatarUrl = avatarMap.get(service.user.avatar_image_id)
            if (avatarUrl) {
              service.user.avatar_url = avatarUrl
            }
          }
        })
      }
    }

    // Transform services
    const services = servicesWithMappedData.map(transformService)

    // Fetch portfolio images for all services in parallel
    const serviceIds = services.map(s => s.id)
    if (serviceIds.length > 0) {
      const { data: portfolioImagesData } = await supabase
        .from('service_portfolio_images')
        .select(`
          service_id,
          display_order,
          images!service_portfolio_images_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
        `)
        .in('service_id', serviceIds)
        .order('display_order', { ascending: true })

      if (portfolioImagesData) {
        // Group portfolio images by service_id
        const portfolioMap = new Map<string, Image[]>()
        for (const item of portfolioImagesData) {
          if (!portfolioMap.has(item.service_id)) {
            portfolioMap.set(item.service_id, [])
          }
          // Handle both image (singular) and images (plural) from PostgREST
          const imageData = Array.isArray(item.images) ? item.images[0] : item.images
          if (imageData) {
            portfolioMap.get(item.service_id)!.push(transformImage(imageData))
          }
        }

        // Assign portfolio images to services
        for (const service of services) {
          const portfolioImages = portfolioMap.get(service.id) || []
          service.portfolio_images = portfolioImages
          // For backward compatibility
          service.portfolioImages = portfolioImages.map(img => img.url)
        }
      }
    }

    return services
  } catch (error) {
    console.error('Error in getServices:', error)
    return []
  }
}

/**
 * Get service counts per category
 * Uses efficient counting by fetching all category_ids with pagination
 */
export async function getServiceCountsByCategory(): Promise<Record<string, number>> {
  try {
    const supabase = await createClient()
    const counts: Record<string, number> = {}
    const pageSize = 1000 // Supabase default limit
    let offset = 0
    let hasMore = true
    
    // Fetch all category_ids in batches to handle Supabase's 1000 row limit
    while (hasMore) {
      const { data, error } = await supabase
        .from('services')
        .select('category_id', { count: 'exact' })
        .range(offset, offset + pageSize - 1)
      
      if (error) {
        console.error('Error fetching service counts:', error)
        break
      }
      
      if (!data || data.length === 0) {
        hasMore = false
        break
      }
      
      // Count services per category
      data.forEach((service) => {
        const categoryId = service.category_id
        if (categoryId) {
          counts[categoryId] = (counts[categoryId] || 0) + 1
        }
      })
      
      // If we got less than pageSize, we've reached the end
      if (data.length < pageSize) {
        hasMore = false
      } else {
        offset += pageSize
      }
    }
    
    return counts
  } catch (error) {
    console.error('Error in getServiceCountsByCategory:', error)
    return {}
  }
}

/**
 * Fetch all categories
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = await createClient()

    // Fetch categories with images using actual foreign key from Supabase
    const { data: categoriesData, error: categoriesError } = await supabase
      .from('categories')
      .select(`
        *,
        images!categories_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .order('name', { ascending: true })

    if (categoriesError || !categoriesData) {
      // PGRST116 means "not found" (0 rows) - this is expected, not an error
      if (categoriesError?.code !== 'PGRST116') {
        console.error('Error fetching categories:', categoriesError)
      }
      return []
    }

    // Map images (plural) to image (singular) for transformCategory
    // All image data comes from the images table via image_id foreign key
    let categoriesWithMappedData = categoriesData.map(category => {
      // Use the joined images object from the foreign key relationship
      const imageObject = Array.isArray(category.images) ? category.images[0] : category.images
      return {
        ...category,
        // Set image to the joined object
        image: imageObject || undefined,
        // Set image_url from the joined image object
        image_url: imageObject?.url || undefined
      }
    })

    // Fallback: If joins didn't work, fetch images separately
    for (const category of categoriesWithMappedData) {
      if (!category.image && category.image_id) {
        const { data: imageData } = await supabase
          .from('images')
          .select('*')
          .eq('id', category.image_id)
          .single()
        if (imageData) {
          category.image = imageData
        }
      }
    }

    return categoriesWithMappedData.map(transformCategory)
  } catch (error) {
    console.error('Error in getCategories:', error)
    return []
  }
}

/**
 * Fetch services with pagination, filtering, and full transformations
 */
export async function getServicesPaginated(options: {
  categoryId?: string
  userId?: string
  page?: number
  limit?: number
  search?: string
}): Promise<{ services: Service[]; total: number; page: number; limit: number; totalPages: number }> {
  try {
    const supabase = await createClient()
    const page = options.page || 1
    const limit = options.limit || 12
    const offset = (page - 1) * limit

    // Build query with image joins using actual foreign key relationships from Supabase
    let query = supabase
      .from('services')
      .select(`
        *,
        images!services_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
        categories!services_category_id_fkey(*, images!categories_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
        users!services_user_id_fkey(id, first_name, last_name, email, phone, location, avatar_image_id, created_at, updated_at)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })

    // Apply category filter
    if (options.categoryId) {
      query = query.eq('category_id', options.categoryId)
    }

    // Apply user filter
    if (options.userId) {
      query = query.eq('user_id', options.userId)
    }

    // Apply search filter
    if (options.search && options.search.trim() !== '') {
      query = query.or(`title.ilike.%${options.search}%,description.ilike.%${options.search}%,short_description.ilike.%${options.search}%`)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data: servicesData, error: servicesError, count } = await query

    if (servicesError) {
      console.error('Error fetching services:', JSON.stringify(servicesError, null, 2))
      console.error('Error details:', {
        message: servicesError.message,
        code: servicesError.code,
        details: servicesError.details,
        hint: servicesError.hint
      })
      return {
        services: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
      }
    }

    if (!servicesData) {
      console.error('No services data returned')
      return {
        services: [],
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit),
      }
    }

    // Map plural forms (images, categories, users) to singular (image, category, user) for transformService
    const servicesWithMappedData = servicesData.map(service => {
      // Handle images: check if images array exists and has items
      let image = service.image
      if (!image && service.images) {
        if (Array.isArray(service.images) && service.images.length > 0) {
          image = service.images[0]
        } else if (!Array.isArray(service.images)) {
          image = service.images
        }
      }

      // Handle categories
      let category = service.category
      if (!category && service.categories) {
        if (Array.isArray(service.categories) && service.categories.length > 0) {
          category = service.categories[0]
        } else if (!Array.isArray(service.categories)) {
          category = service.categories
        }
      }

      // Handle users
      let user = service.user
      if (!user && service.users) {
        if (Array.isArray(service.users) && service.users.length > 0) {
          user = service.users[0]
        } else if (!Array.isArray(service.users)) {
          user = service.users
        }
      }

      return {
        ...service,
        image,
        category,
        user,
      }
    })

    // Fetch avatar URLs for all users that have avatar_image_id but no avatar_url
    const usersNeedingAvatars = servicesWithMappedData
      .map(s => s.user)
      .filter((u): u is any => u && u.avatar_image_id && !u.avatar_url)
    
    if (usersNeedingAvatars.length > 0) {
      const avatarImageIds = [...new Set(usersNeedingAvatars.map(u => u.avatar_image_id))]
      const { data: avatarImages } = await supabase
        .from('images')
        .select('id, url')
        .in('id', avatarImageIds)
      
      if (avatarImages) {
        const avatarMap = new Map(avatarImages.map(img => [img.id, img.url]))
        // Update users with avatar URLs
        servicesWithMappedData.forEach(service => {
          if (service.user && service.user.avatar_image_id && !service.user.avatar_url) {
            const avatarUrl = avatarMap.get(service.user.avatar_image_id)
            if (avatarUrl) {
              service.user.avatar_url = avatarUrl
            }
          }
        })
      }
    }

    // Transform services
    const services = servicesWithMappedData.map(transformService)

    // Fetch portfolio images for all services in parallel
    const serviceIds = services.map(s => s.id)
    if (serviceIds.length > 0) {
      const { data: portfolioImagesData } = await supabase
        .from('service_portfolio_images')
        .select(`
          service_id,
          display_order,
          images!service_portfolio_images_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
        `)
        .in('service_id', serviceIds)
        .order('display_order', { ascending: true })

      if (portfolioImagesData) {
        // Group portfolio images by service_id
        const portfolioMap = new Map<string, Image[]>()
        for (const item of portfolioImagesData) {
          if (!portfolioMap.has(item.service_id)) {
            portfolioMap.set(item.service_id, [])
          }
          // Handle both image (singular) and images (plural) from PostgREST
          const imageData = Array.isArray(item.images) ? item.images[0] : item.images
          if (imageData) {
            portfolioMap.get(item.service_id)!.push(transformImage(imageData))
          }
        }

        // Assign portfolio images to services
        for (const service of services) {
          const portfolioImages = portfolioMap.get(service.id) || []
          service.portfolio_images = portfolioImages
          // For backward compatibility
          service.portfolioImages = portfolioImages.map(img => img.url)
        }
      }
    }

    const total = count || 0
    const totalPages = Math.ceil(total / limit)

    return {
      services,
      total,
      page,
      limit,
      totalPages,
    }
  } catch (error) {
    console.error('Error in getServicesPaginated:', error)
    return {
      services: [],
      total: 0,
      page: options.page || 1,
      limit: options.limit || 12,
      totalPages: 0,
    }
  }
}

/**
 * Fetch services by category slug
 */
export async function getServicesByCategorySlug(
  slug: string
): Promise<Service[]> {
  try {
    const supabase = await createClient()

    // If no slug provided, return all services
    if (!slug || slug.trim() === '') {
      return getServices()
    }

    // First, get the category by slug
    const { data: categoryData, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .single()

    if (categoryError || !categoryData) {
      // PGRST116 means "not found" (0 rows) - this is expected, not an error
      if (categoryError?.code !== 'PGRST116') {
        console.error('Error fetching category:', categoryError)
      }
      return []
    }

    // Then, get services by category_id
    return getServices(categoryData.id)
  } catch (error) {
    console.error('Error in getServicesByCategorySlug:', error)
    return []
  }
}

// getHosts removed - use getUsers with role filter instead

/**
 * Fetch service packages by service ID
 */
export async function getServicePackages(
  serviceId: string
): Promise<ServicePackage[]> {
  try {
    const supabase = await createClient()

    const { data: packagesData, error: packagesError } = await supabase
      .from('service_packages')
      .select(`
        *,
        images!service_packages_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', serviceId)
      .order('price', { ascending: true })

    if (packagesError || !packagesData) {
      console.error('Error fetching service packages:', packagesError)
      return []
    }

    // Map images (plural) to image (singular) for transformServicePackage
    const packagesWithImage = packagesData.map(pkg => ({
      ...pkg,
      image: pkg.image || (Array.isArray(pkg.images) ? pkg.images[0] : pkg.images)
    }))
    return packagesWithImage.map(transformServicePackage)
  } catch (error) {
    console.error('Error in getServicePackages:', error)
    return []
  }
}

/**
 * Fetch qualifications by user ID (replaces host ID)
 */
export async function getQualifications(
  userId: string
): Promise<Qualification[]> {
  try {
    const supabase = await createClient()

    const { data: qualificationsData, error: qualificationsError } =
      await supabase
        .from('qualifications')
        .select('*')
        .eq('user_id', userId)
        .order('type', { ascending: true })

    if (qualificationsError || !qualificationsData) {
      console.error('Error fetching qualifications:', qualificationsError)
      return []
    }

    return qualificationsData.map(transformQualification)
  } catch (error) {
    console.error('Error in getQualifications:', error)
    return []
  }
}

/**
 * Fetch reviews by service ID
 */
export async function getReviews(serviceId: string): Promise<Review[]> {
  try {
    const supabase = await createClient()

    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select(`
        *,
        users!reviews_user_id_fkey(id, first_name, last_name, email, phone, location, created_at, updated_at),
        images!reviews_author_avatar_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', serviceId)
      .order('created_at', { ascending: false })

    if (reviewsError || !reviewsData) {
      console.error('Error fetching reviews:', reviewsError)
      return []
    }

    // Map users/images (plural) to user/image (singular) for transformReview
    const reviewsWithMappedData = reviewsData.map(review => ({
      ...review,
      user: review.user || (Array.isArray(review.users) ? review.users[0] : review.users),
      author_avatar_image: review.author_avatar_image || (Array.isArray(review.images) ? review.images[0] : review.images)
    }))
    return reviewsWithMappedData.map(transformReview)
  } catch (error) {
    console.error('Error in getReviews:', error)
    return []
  }
}

/**
 * Fetch all reviews for services belonging to a user
 */
export async function getUserServiceReviews(userId: string): Promise<Review[]> {
  try {
    const supabase = await createClient()

    // First, get all service IDs for this user
    const { data: servicesData, error: servicesError } = await supabase
      .from('services')
      .select('id')
      .eq('user_id', userId)

    if (servicesError || !servicesData || servicesData.length === 0) {
      return []
    }

    const serviceIds = servicesData.map(s => s.id)

    // Fetch all reviews for these services
    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select(`
        *,
        users!reviews_user_id_fkey(id, first_name, last_name, email, phone, location, created_at, updated_at),
        images!reviews_author_avatar_image_id_fkey(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .in('service_id', serviceIds)
      .order('created_at', { ascending: false })

    if (reviewsError || !reviewsData) {
      console.error('Error fetching user service reviews:', reviewsError)
      return []
    }

    // Map users/images (plural) to user/image (singular) for transformReview
    const reviewsWithMappedData = reviewsData.map(review => ({
      ...review,
      user: review.user || (Array.isArray(review.users) ? review.users[0] : review.users),
      author_avatar_image: review.author_avatar_image || (Array.isArray(review.images) ? review.images[0] : review.images)
    }))
    return reviewsWithMappedData.map(transformReview)
  } catch (error) {
    console.error('Error in getUserServiceReviews:', error)
    return []
  }
}

