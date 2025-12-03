import type React from 'react'

// Core Data Types
export interface Category {
  id: string
  name: string
  image_id?: string
  image?: Image
  image_url?: string // For backward compatibility during migration
  count: number | null
  status?: 'available' | 'coming-soon'
  slug: string
  description?: string
  created_at?: string
  updated_at?: string
}

// Host interface removed - use User instead
// All host data is now stored in the users table

// Service Package
export interface ServicePackage {
  id: string
  name: string
  price: number
  priceUnit: 'group' | 'guest' | 'person' | 'hour' | 'day'
  duration?: string
  description?: string
  image_id?: string
  image?: Image
  image_url?: string // For backward compatibility during migration
  service_id?: string
  created_at?: string
  updated_at?: string
}

// Qualification
export interface Qualification {
  id: string
  title: string
  description: string
  icon?: string
  user_id?: string // Changed from host_id to user_id
  type?: 'experience' | 'highlight' | 'education'
  created_at?: string
  updated_at?: string
}

// Image
export interface Image {
  id: string
  url: string
  alt_text?: string
  width?: number
  height?: number
  size_bytes?: number
  mime_type?: string
  user_id?: string // Added for ownership tracking
  created_at?: string
  updated_at?: string
}

// User (linked to auth.users)
export interface User {
  id: string
  first_name: string
  last_name: string
  email: string
  avatar_url?: string
  role?: 'admin' | 'user' | 'host' | 'super-admin' | 'moderator' | 'service-provider'
  created_at?: string
  updated_at?: string
}

// Profile (linked to users)
export interface Profile {
  id: string
  user_id: string
  phone?: string
  location?: string
  avatar_image_id?: string
  avatar_image?: Image
  cover_image_id?: string
  cover_image?: Image
  bio?: string
  role?: string
  profile_link?: string
  created_at?: string
  updated_at?: string
}

// Review
export interface Review {
  id: string
  author: string
  author_avatar_image_id?: string
  author_avatar_image?: Image
  authorAvatar?: string // For backward compatibility during migration
  authorLocation?: string
  rating: number
  date: string
  text: string
  service_id?: string
  user_id?: string // Changed from customer_id - single source of truth
  user?: User
  host_reply?: string
  host_reply_date?: string
  created_at?: string
  updated_at?: string
}

// Location Information
export interface LocationInfo {
  serviceAreas?: string[]
  canComeToYou?: boolean
  canComeToMe?: boolean
  address?: string
  city?: string
  state?: string
  zipCode?: string
}

// Guest Requirements
export interface GuestRequirements {
  minAge?: number
  maxGuests?: number
  description?: string
}

// Accessibility Information
export interface AccessibilityInfo {
  description?: string
  learnMoreLink?: string
}

// Cancellation Policy
export interface CancellationPolicy {
  type: 'free' | 'moderate' | 'strict' | 'custom'
  description?: string
  daysBefore?: number
}

export interface Service {
  id: string
  title: string
  description?: string
  fullDescription?: string
  shortDescription?: string
  image_id?: string
  image?: Image
  image_url?: string // For backward compatibility during migration
  price: number
  priceUnit: 'group' | 'guest' | 'person' | 'hour' | 'day'
  rating?: number
  reviewCount?: number
  location?: string
  category_id?: string
  category?: Category
  user_id?: string // Changed from host_id - single source of truth
  user?: User // Changed from host - use User instead
  serviceType?: string
  serviceLocation?: string
  cancellationPolicy?: CancellationPolicy
  guestRequirements?: GuestRequirements
  accessibility?: AccessibilityInfo
  portfolioImages?: string[] // Deprecated - use portfolio_images
  portfolio_images?: Image[]
  qualifications?: Qualification[]
  packages?: ServicePackage[]
  reviews?: Review[]
  locationInfo?: LocationInfo
  availability?: 'available' | 'unavailable' | 'limited'
  isSaved?: boolean
  created_at?: string
  updated_at?: string
}


// Header Component Types
export interface NavigationItem {
  label: string
  href: string
  badge?: string
  active?: boolean
  icon?: React.ReactNode
}

export interface UserMenuItem {
  label: string
  href?: string
  icon?: React.ReactNode
  separator?: boolean
  onClick?: () => void
}

export interface SearchField {
  label: string
  placeholder?: string
  type?: 'text' | 'date' | 'select'
  options?: { label: string; value: string }[]
}

export interface SearchValues {
  [key: string]: string | undefined
}

export interface SearchConfig {
  showSearch?: boolean
  searchFields?: SearchField[]
  onSearch?: (values: SearchValues) => void
  mobilePlaceholder?: string
}

export interface BrandConfig {
  logo?: React.ReactNode
  name: string
  href: string
  logoColor?: string
  textColor?: string
}

// Footer Component Types
export interface FooterLink {
  label: string
  href: string
  external?: boolean
}

export interface FooterSection {
  title: string
  links: FooterLink[]
}

export interface FooterConfig {
  sections?: FooterSection[]
  brand?: BrandConfig
  copyright?: string
  showBrand?: boolean
}

// Card Component Types
export interface CardConfig {
  width?: number | string
  height?: number | string
  borderRadius?: number | string
  className?: string
}

// Carousel Component Types
export interface CarouselOptions {
  align?: 'start' | 'center' | 'end'
  loop?: boolean
  dragFree?: boolean
  containScroll?: 'trimSnaps' | 'keepSnaps'
  slidesToScroll?: number
}

// Category Carousel Types
export interface CategoryCarouselProps {
  title: string
  categories: Category[]
  location?: string
  renderCategory?: (category: Category) => React.ReactNode
  onCategoryClick?: (category: Category) => void
  /**
   * Function to generate href for category cards
   * If not provided, defaults to `/services?category=${category.slug}`
   */
  getCategoryHref?: (category: Category) => string
  cardConfig?: CardConfig
  carouselConfig?: CarouselOptions
  showHeader?: boolean
  showCount?: boolean
  className?: string
  headerClassName?: string
}

// Service Carousel Types
export interface ServiceCarouselProps {
  title: string
  services: Service[]
  viewAllHref?: string
  renderService?: (service: Service) => React.ReactNode
  onServiceClick?: (service: Service) => void
  onWishlistClick?: (service: Service) => void
  /**
   * Function to generate href for service cards
   * If not provided, defaults to `/services/${service.id}`
   */
  getServiceHref?: (service: Service) => string
  /**
   * Function to generate href for "view all" link
   * If not provided, defaults to `/services?category=${title.toLowerCase()}`
   */
  getViewAllHref?: () => string
  cardConfig?: CardConfig
  carouselConfig?: CarouselOptions
  showWishlist?: boolean
  showRating?: boolean
  showHeader?: boolean
  className?: string
  headerClassName?: string
}

// Header Component Types
export interface HeaderProps {
  brand?: BrandConfig
  navigationItems?: NavigationItem[]
  searchConfig?: SearchConfig
  userMenuItems?: UserMenuItem[]
  actions?: React.ReactNode[]
  showThemeToggle?: boolean
  showUserMenu?: boolean
  showSearch?: boolean
  className?: string
  sticky?: boolean
}

// Footer Component Types
export interface FooterProps {
  sections?: FooterSection[]
  brand?: BrandConfig
  copyright?: string
  showBrand?: boolean
  className?: string
}

