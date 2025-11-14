'use client'

import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface StarRatingProps {
  /**
   * The rating value (0-5)
   */
  rating: number
  /**
   * Maximum number of stars (default: 5)
   */
  maxStars?: number
  /**
   * Size of the stars in pixels (default: 16)
   */
  size?: number
  /**
   * Show the numeric rating next to stars
   */
  showValue?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Color variant for the stars
   */
  variant?: 'default' | 'primary' | 'muted'
}

/**
 * StarRating - A reusable component for displaying star ratings
 * 
 * @example
 * ```tsx
 * <StarRating rating={4.5} showValue size={20} />
 * ```
 */
export function StarRating({
  rating,
  maxStars = 5,
  size = 16,
  showValue = false,
  className,
  variant = 'default',
}: StarRatingProps) {
  const clampedRating = Math.min(Math.max(rating, 0), maxStars)
  const fullStars = Math.floor(clampedRating)
  const hasHalfStar = clampedRating % 1 >= 0.5

  const getStarColor = () => {
    switch (variant) {
      case 'primary':
        return 'fill-primary text-primary'
      case 'muted':
        return 'fill-muted text-muted'
      default:
        return 'fill-yellow-400 text-yellow-400'
    }
  }

  return (
    <div className={cn('flex items-center gap-0.5', className)}>
      {[...Array(maxStars)].map((_, index) => {
        const isFull = index < fullStars
        const isHalf = index === fullStars && hasHalfStar
        const isEmpty = index >= fullStars && !isHalf

        return (
          <Star
            key={index}
            className={cn(
              'transition-colors',
              {
                [getStarColor()]: isFull || isHalf,
                'fill-muted text-muted': isEmpty,
              }
            )}
            style={{ width: size, height: size }}
          />
        )
      })}
      {showValue && (
        <span className="ml-1 text-sm font-medium text-foreground">
          {clampedRating.toFixed(1)}
        </span>
      )}
    </div>
  )
}

