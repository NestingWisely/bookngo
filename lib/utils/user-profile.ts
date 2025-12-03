import { type Review, type Service, type Category } from '@/types'
import { createClient } from '@/lib/supabase/server'

/**
 * Calculate rating breakdown from reviews
 */
export function calculateRatingBreakdown(reviews: Review[]) {
  const breakdown = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  }

  reviews.forEach((review) => {
    const rating = Math.round(review.rating)
    if (rating >= 1 && rating <= 5) {
      breakdown[rating as keyof typeof breakdown]++
    }
  })

  const total = reviews.length

  return [
    {
      rating: 5,
      count: breakdown[5],
      percentage: total > 0 ? (breakdown[5] / total) * 100 : 0,
    },
    {
      rating: 4,
      count: breakdown[4],
      percentage: total > 0 ? (breakdown[4] / total) * 100 : 0,
    },
    {
      rating: 3,
      count: breakdown[3],
      percentage: total > 0 ? (breakdown[3] / total) * 100 : 0,
    },
    {
      rating: 2,
      count: breakdown[2],
      percentage: total > 0 ? (breakdown[2] / total) * 100 : 0,
    },
    {
      rating: 1,
      count: breakdown[1],
      percentage: total > 0 ? (breakdown[1] / total) * 100 : 0,
    },
  ]
}

/**
 * Calculate category breakdown from services
 */
export function calculateCategoryBreakdown(
  services: Service[],
  categories: Category[]
): Array<{
  category: Category
  count: number
  averageRating?: number
}> {
  const categoryMap = new Map<string, { count: number; ratings: number[] }>()

  services.forEach((service) => {
    if (service.category_id && service.category) {
      const existing = categoryMap.get(service.category_id) || {
        count: 0,
        ratings: [],
      }
      existing.count++
      if (service.rating) {
        existing.ratings.push(service.rating)
      }
      categoryMap.set(service.category_id, existing)
    }
  })

  return Array.from(categoryMap.entries())
    .map(([categoryId, data]) => {
      const category = categories.find((c) => c.id === categoryId)
      if (!category) return null

      const averageRating =
        data.ratings.length > 0
          ? data.ratings.reduce((sum, r) => sum + r, 0) / data.ratings.length
          : undefined

      return {
        category,
        count: data.count,
        averageRating,
      }
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
}

/**
 * Get user verification badges from Supabase
 * Returns array of verification types that are verified
 */
export async function getUserVerifications(
  userId: string
): Promise<Array<'identity' | 'background-check' | 'vetted' | 'professional' | 'email' | 'phone' | 'insurance' | 'licensed'>> {
  try {
    const supabase = await createClient()

    const { data, error } = await supabase
      .from('user_verifications')
      .select('verification_type')
      .eq('user_id', userId)
      .eq('is_verified', true)
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`) // Only non-expired verifications

    if (error) {
      console.error('Error fetching user verifications:', error)
      return []
    }

    return (data || []).map((v) => v.verification_type) as Array<
      'identity' | 'background-check' | 'vetted' | 'professional' | 'email' | 'phone' | 'insurance' | 'licensed'
    >
  } catch (error) {
    console.error('Error in getUserVerifications:', error)
    return []
  }
}

/**
 * Calculate average response time from actual message data in Supabase
 * Returns formatted string (e.g., "2 hours" or "1 day")
 */
export async function calculateResponseTime(userId: string): Promise<string> {
  try {
    const supabase = await createClient()

    // Call the database function to calculate response time
    const { data, error } = await supabase.rpc('calculate_user_response_time', {
      p_user_id: userId,
    })

    if (error) {
      console.error('Error calculating response time:', error)
      return 'N/A'
    }

    const avgHours = parseFloat(data || '0')

    if (avgHours === 0) {
      return 'N/A'
    }

    if (avgHours < 24) {
      const hours = Math.round(avgHours)
      return `${hours} hour${hours !== 1 ? 's' : ''}`
    }

    const days = Math.round(avgHours / 24)
    return `${days} day${days !== 1 ? 's' : ''}`
  } catch (error) {
    console.error('Error in calculateResponseTime:', error)
    return 'N/A'
  }
}

/**
 * Calculate response rate from actual message data in Supabase
 * Returns percentage (0-100)
 */
export async function calculateResponseRate(userId: string): Promise<number> {
  try {
    const supabase = await createClient()

    // Call the database function to calculate response rate
    const { data, error } = await supabase.rpc('calculate_user_response_rate', {
      p_user_id: userId,
    })

    if (error) {
      console.error('Error calculating response rate:', error)
      return 0
    }

    return Math.round(parseFloat(data || '0'))
  } catch (error) {
    console.error('Error in calculateResponseRate:', error)
    return 0
  }
}

