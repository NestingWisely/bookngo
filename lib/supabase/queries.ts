import { createClient } from './server'
import {
  type Service,
  type Category,
  type Host,
  type ServicePackage,
  type Qualification,
  type Review,
  type Customer,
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
  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    phone: row.phone,
    location: row.location,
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

/**
 * Transform database row to Host type
 */
function transformHost(row: any): Host {
  return {
    id: row.id,
    name: row.name,
    avatar_image_id: row.avatar_image_id,
    avatar_image: row.avatar_image ? transformImage(row.avatar_image) : undefined,
    avatar: row.avatar_image?.url || row.avatar, // For backward compatibility
    role: row.role,
    profileLink: row.profile_link,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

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

  // Add host if exists
  if (row.host) {
    service.host = transformHost(row.host)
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
    host_id: row.host_id,
    title: row.title,
    description: row.description,
    icon: row.icon,
    type: row.type,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to Customer type
 */
function transformCustomer(row: any): Customer {
  return {
    id: row.id,
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    avatar: row.avatar,
    location: row.location,
    phone: row.phone,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

/**
 * Transform database row to Review type
 */
function transformReview(row: any): Review {
  return {
    id: row.id,
    service_id: row.service_id,
    author: row.author,
    author_avatar_image_id: row.author_avatar_image_id,
    author_avatar_image: row.author_avatar_image ? transformImage(row.author_avatar_image) : undefined,
    authorAvatar: row.author_avatar_image?.url || row.author_avatar, // For backward compatibility
    authorLocation: row.author_location,
    rating: row.rating,
    date: row.date,
    text: row.text,
    customer_id: row.customer_id, // Deprecated - use user_id
    user_id: row.user_id,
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

    // Fetch service with image, category, and host (with their images)
    const { data: serviceData, error: serviceError } = await supabase
      .from('services')
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
        category:categories(*, image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
        host:hosts(*, avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at))
      `)
      .eq('id', id)
      .single()

    if (serviceError || !serviceData) {
      console.error('Error fetching service:', serviceError)
      return null
    }

    const service = transformService(serviceData)

    // Fetch portfolio images from service_portfolio_images table
    const { data: portfolioImagesData, error: portfolioImagesError } = await supabase
      .from('service_portfolio_images')
      .select(`
        image_id,
        display_order,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('display_order', { ascending: true })

    if (!portfolioImagesError && portfolioImagesData) {
      service.portfolio_images = portfolioImagesData
        .map(item => item.image ? transformImage(item.image) : null)
        .filter((img): img is Image => img !== null)
      // For backward compatibility, also set portfolioImages as URLs
      service.portfolioImages = service.portfolio_images.map(img => img.url)
    }

    // Fetch service packages (with images)
    const { data: packagesData, error: packagesError } = await supabase
      .from('service_packages')
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('price', { ascending: true })

    if (!packagesError && packagesData) {
      service.packages = packagesData.map(transformServicePackage)
    }

    // Fetch qualifications if host exists
    if (service.host?.id) {
      const { data: qualificationsData, error: qualificationsError } =
        await supabase
          .from('qualifications')
          .select('*')
          .eq('host_id', service.host.id)
          .order('type', { ascending: true })

      if (!qualificationsError && qualificationsData) {
        service.qualifications = qualificationsData.map(transformQualification)
      }
    }

    // Fetch reviews (with user and avatar image)
    const { data: reviewsData, error: reviewsError } = await supabase
      .from('reviews')
      .select(`
        *,
        user:users(id, first_name, last_name, email, phone, location, created_at, updated_at),
        author_avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', id)
      .order('created_at', { ascending: false })

    if (!reviewsError && reviewsData) {
      service.reviews = reviewsData.map(transformReview)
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

    // Build query with image joins
    let query = supabase
      .from('services')
      .select(`
        *,
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
        category:categories(*, image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
        host:hosts(*, avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at))
      `)
      .order('created_at', { ascending: false })

    if (categoryId) {
      query = query.eq('category_id', categoryId)
    }

    const { data: servicesData, error: servicesError } = await query

    if (servicesError || !servicesData) {
      console.error('Error fetching services:', servicesError)
      return []
    }

    // Transform services
    const services = servicesData.map(transformService)

    // Fetch portfolio images for all services in parallel
    const serviceIds = services.map(s => s.id)
    if (serviceIds.length > 0) {
      const { data: portfolioImagesData } = await supabase
        .from('service_portfolio_images')
        .select(`
          service_id,
          display_order,
          image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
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
          if (item.image) {
            portfolioMap.get(item.service_id)!.push(transformImage(item.image))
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
 * Fetch all categories
 */
export async function getCategories(): Promise<Category[]> {
  try {
    const supabase = await createClient()

    const { data: categoriesData, error: categoriesError } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    if (categoriesError || !categoriesData) {
      console.error('Error fetching categories:', categoriesError)
      return []
    }

    return categoriesData.map(transformCategory)
  } catch (error) {
    console.error('Error in getCategories:', error)
    return []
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

    // First, get the category by slug
    const { data: categoryData, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', slug)
      .single()

    if (categoryError || !categoryData) {
      console.error('Error fetching category:', categoryError)
      return []
    }

    // Then, get services by category_id
    return getServices(categoryData.id)
  } catch (error) {
    console.error('Error in getServicesByCategorySlug:', error)
    return []
  }
}

/**
 * Fetch all hosts
 */
export async function getHosts(): Promise<Host[]> {
  try {
    const supabase = await createClient()

    const { data: hostsData, error: hostsError } = await supabase
      .from('hosts')
      .select(`
        *,
        avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .order('name', { ascending: true })

    if (hostsError || !hostsData) {
      console.error('Error fetching hosts:', hostsError)
      return []
    }

    return hostsData.map(transformHost)
  } catch (error) {
    console.error('Error in getHosts:', error)
    return []
  }
}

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
        image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', serviceId)
      .order('price', { ascending: true })

    if (packagesError || !packagesData) {
      console.error('Error fetching service packages:', packagesError)
      return []
    }

    return packagesData.map(transformServicePackage)
  } catch (error) {
    console.error('Error in getServicePackages:', error)
    return []
  }
}

/**
 * Fetch qualifications by host ID
 */
export async function getQualifications(
  hostId: string
): Promise<Qualification[]> {
  try {
    const supabase = await createClient()

    const { data: qualificationsData, error: qualificationsError } =
      await supabase
        .from('qualifications')
        .select('*')
        .eq('host_id', hostId)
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
        user:users(id, first_name, last_name, email, phone, location, created_at, updated_at),
        author_avatar_image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)
      `)
      .eq('service_id', serviceId)
      .order('created_at', { ascending: false })

    if (reviewsError || !reviewsData) {
      console.error('Error fetching reviews:', reviewsError)
      return []
    }

    return reviewsData.map(transformReview)
  } catch (error) {
    console.error('Error in getReviews:', error)
    return []
  }
}
