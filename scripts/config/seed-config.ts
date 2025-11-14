/**
 * Configuration for enterprise-grade service seeding
 */

export interface CategoryConfig {
  slug: string
  name: string
  serviceCount: number
  priceRange: {
    min: number
    max: number
  }
  priceUnits: ('group' | 'guest' | 'person' | 'hour' | 'day')[]
  specialties: string[]
}

export interface SeedConfig {
  totalServices: number
  categories: CategoryConfig[]
  hosts: {
    total: number
    servicesPerHost: {
      min: number
      max: number
    }
  }
  packages: {
    servicesWithPackages: number // percentage (0-100)
    packagesPerService: {
      min: number
      max: number
    }
  }
  reviews: {
    servicesWithReviews: number // percentage (0-100)
    reviewsPerService: {
      min: number
      max: number
    }
  }
  qualifications: {
    hostsWithQualifications: number // percentage (0-100)
    qualificationsPerHost: {
      min: number
      max: number
    }
  }
  portfolio: {
    servicesWithPortfolio: number // percentage (0-100)
    imagesPerService: {
      min: number
      max: number
    }
  }
  batchSize: number
  enableProgress: boolean
}

/**
 * Enterprise-grade seed configuration
 * Target: 3000 services distributed across categories
 */
export const enterpriseSeedConfig: SeedConfig = {
  totalServices: 3000,
  categories: [
    {
      slug: 'photography',
      name: 'Photography',
      serviceCount: 1100, // ~37% of total (matches category count: 11)
      priceRange: { min: 100, max: 5000 },
      priceUnits: ['group', 'hour', 'day'],
      specialties: [
        'wedding photography', 'portrait photography', 'event photography', 'family photography',
        'corporate photography', 'lifestyle photography', 'commercial photography', 'real estate photography',
        'fashion photography', 'food photography', 'drone photography', 'boudoir photography'
      ]
    },
    {
      slug: 'chefs',
      name: 'Chefs',
      serviceCount: 600, // ~20% of total (matches category count: 6)
      priceRange: { min: 50, max: 500 },
      priceUnits: ['person', 'group', 'hour'],
      specialties: [
        'Italian cuisine', 'French cuisine', 'Asian cuisine', 'Mediterranean cuisine', 'American cuisine',
        'Mexican cuisine', 'Indian cuisine', 'seafood', 'vegetarian cuisine', 'vegan cuisine',
        'farm-to-table', 'fusion cuisine', 'BBQ', 'desserts', 'pastry'
      ]
    },
    {
      slug: 'spa-treatments',
      name: 'Spa treatments',
      serviceCount: 300, // ~10% of total (matches category count: 3)
      priceRange: { min: 100, max: 300 },
      priceUnits: ['person', 'hour'],
      specialties: [
        'facials', 'body treatments', 'waxing', 'manicures', 'pedicures', 'massage therapy',
        'aromatherapy', 'hydrotherapy', 'exfoliation treatments', 'anti-aging treatments', 'detox treatments'
      ]
    },
    {
      slug: 'massage',
      name: 'Massage',
      serviceCount: 100, // ~3% of total (matches category count: 1)
      priceRange: { min: 80, max: 200 },
      priceUnits: ['hour', 'person'],
      specialties: [
        'Swedish massage', 'deep tissue massage', 'sports massage', 'prenatal massage', 'therapeutic massage',
        'hot stone massage', 'aromatherapy massage', 'reflexology', 'Thai massage', 'shiatsu massage'
      ]
    },
    {
      slug: 'training',
      name: 'Training',
      serviceCount: 100, // ~3% of total (matches category count: 1)
      priceRange: { min: 50, max: 150 },
      priceUnits: ['hour', 'person', 'group'],
      specialties: [
        'weight loss', 'muscle building', 'cardio training', 'strength training', 'functional training',
        'yoga', 'pilates', 'crossfit', 'sports conditioning', 'rehabilitation', 'senior fitness',
        'athletic performance', 'flexibility training', 'endurance training'
      ]
    },
    {
      slug: 'makeup',
      name: 'Makeup',
      serviceCount: 100, // ~3% of total (matches category count: 1)
      priceRange: { min: 100, max: 400 },
      priceUnits: ['person', 'group'],
      specialties: [
        'bridal makeup', 'editorial makeup', 'special effects makeup', 'airbrush makeup', 'natural makeup',
        'glamour makeup', 'photography makeup', 'event makeup', 'theatrical makeup', 'beauty makeup'
      ]
    },
    {
      slug: 'catering',
      name: 'Catering',
      serviceCount: 100, // ~3% of total (matches category count: 1)
      priceRange: { min: 20, max: 100 },
      priceUnits: ['person', 'group'],
      specialties: [
        'wedding catering', 'corporate catering', 'event catering', 'party catering', 'buffet catering',
        'plated meals', 'cocktail parties', 'brunch catering', 'holiday catering', 'specialty catering'
      ]
    }
  ],
  hosts: {
    total: 600, // ~5 services per host on average
    servicesPerHost: {
      min: 1,
      max: 8
    }
  },
  packages: {
    servicesWithPackages: 90, // 90% of services have packages
    packagesPerService: {
      min: 1,
      max: 5
    }
  },
  reviews: {
    servicesWithReviews: 90, // 90% of services have reviews
    reviewsPerService: {
      min: 1,
      max: 100
    }
  },
  qualifications: {
    hostsWithQualifications: 90, // 90% of hosts have qualifications
    qualificationsPerHost: {
      min: 1,
      max: 5
    }
  },
  portfolio: {
    servicesWithPortfolio: 95, // 95% of services have portfolio images
    imagesPerService: {
      min: 3,
      max: 10
    }
  },
  batchSize: 100, // Insert services in batches of 100
  enableProgress: true
}

/**
 * Calculate actual service counts to match total
 */
export function calculateServiceCounts(config: SeedConfig): number[] {
  const categoryCounts = config.categories.map(cat => cat.serviceCount)
  const total = categoryCounts.reduce((sum, count) => sum + count, 0)
  
  // If total doesn't match target, adjust proportionally
  if (total !== config.totalServices) {
    const ratio = config.totalServices / total
    return categoryCounts.map(count => Math.round(count * ratio))
  }
  
  return categoryCounts
}

/**
 * Get category config by slug
 */
export function getCategoryConfig(slug: string, config: SeedConfig): CategoryConfig | undefined {
  return config.categories.find(cat => cat.slug === slug)
}

