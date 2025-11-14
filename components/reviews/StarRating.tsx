'use client'

import * as React from 'react'
import { Star } from 'lucide-react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const starRatingVariants = cva('flex items-center gap-0.5', {
  variants: {
    size: {
      sm: 'gap-0.5',
      md: 'gap-1',
      lg: 'gap-1.5',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})

const starColorVariants = cva('transition-colors', {
  variants: {
    variant: {
      default: 'fill-yellow-400 text-yellow-400',
      primary: 'fill-primary text-primary',
      muted: 'fill-muted text-muted',
    },
    state: {
      full: '',
      empty: 'fill-muted text-muted',
    },
  },
  defaultVariants: {
    variant: 'default',
    state: 'full',
  },
})

export interface StarRatingProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof starRatingVariants> {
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
  starSize?: number
  /**
   * Show the numeric rating next to stars
   */
  showValue?: boolean
  /**
   * Number of decimal places for displayed value (default: 2)
   */
  decimalPlaces?: number
  /**
   * Color variant for the stars
   */
  starVariant?: 'default' | 'primary' | 'muted'
}

/**
 * StarRating - A reusable shadcn UI-compatible component for displaying star ratings
 * 
 * @example
 * ```tsx
 * <StarRating rating={4.57} showValue starSize={20} />
 * ```
 * 
 * @example
 * ```tsx
 * <StarRating rating={4.5} starVariant="primary" size="lg" />
 * ```
 */
const StarRating = React.forwardRef<HTMLDivElement, StarRatingProps>(
  (
    {
      rating,
      maxStars = 5,
      starSize = 16,
      showValue = false,
      decimalPlaces = 2,
      starVariant = 'default',
      size,
      className,
      ...props
    },
    ref
  ) => {
    const clampedRating = Math.min(Math.max(rating, 0), maxStars)
    const fullStars = Math.floor(clampedRating)
    const partialStarFill = clampedRating % 1
    const hasPartialStar = partialStarFill > 0

    return (
      <div
        ref={ref}
        className={cn(starRatingVariants({ size }), className)}
        {...props}
      >
        {[...Array(maxStars)].map((_, index) => {
          const isFull = index < fullStars
          const isPartial = index === fullStars && hasPartialStar
          const isEmpty = index >= fullStars && !isPartial

          if (isPartial) {
            // Use clip-path for accurate partial star display (left-to-right fill)
            const fillPercentage = partialStarFill * 100
            return (
              <div
                key={index}
                className="relative"
                style={{ width: starSize, height: starSize }}
              >
                {/* Empty star background */}
                <Star
                  className={cn(starColorVariants({ variant: starVariant, state: 'empty' }))}
                  style={{ width: starSize, height: starSize }}
                />
                {/* Filled portion using clip-path polygon for left-to-right fill */}
                <div
                  className="absolute inset-0"
                  style={{
                    clipPath: `polygon(0 0, ${fillPercentage}% 0, ${fillPercentage}% 100%, 0 100%)`,
                  }}
                >
                  <Star
                    className={cn(starColorVariants({ variant: starVariant, state: 'full' }))}
                    style={{ width: starSize, height: starSize }}
                  />
                </div>
              </div>
            )
          }

          return (
            <Star
              key={index}
              className={cn(
                starColorVariants({
                  variant: starVariant,
                  state: isFull ? 'full' : 'empty',
                })
              )}
              style={{ width: starSize, height: starSize }}
            />
          )
        })}
        {showValue && (
          <span className="ml-1 text-sm font-medium text-foreground">
            {clampedRating.toFixed(decimalPlaces)}
          </span>
        )}
      </div>
    )
  }
)
StarRating.displayName = 'StarRating'

export { StarRating, starRatingVariants }

