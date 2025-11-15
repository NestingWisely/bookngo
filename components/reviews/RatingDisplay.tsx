'use client'

import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { StarRating } from './StarRating'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const ratingDisplayVariants = cva('', {
  variants: {
    variant: {
      heading: 'space-y-2',
      inline: 'flex items-center gap-2',
    },
  },
  defaultVariants: {
    variant: 'heading',
  },
})

const headingSizeVariants = cva('text-foreground mb-2 font-semibold', {
  variants: {
    size: {
      sm: 'text-lg leading-6',
      md: 'text-[22px] leading-[26px]',
      lg: 'text-2xl leading-8',
    },
  },
  defaultVariants: {
    size: 'md',
  },
})

export interface RatingDisplayProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof ratingDisplayVariants> {
  /**
   * The rating value (0-5)
   */
  rating: number
  /**
   * The number of reviews
   */
  reviewCount?: number
  /**
   * Size of the stars in pixels (default: 20)
   */
  starSize?: number
  /**
   * Show the numeric rating value next to stars (default: false)
   */
  showValue?: boolean
  /**
   * Show the review count (default: true)
   */
  showReviewCount?: boolean
  /**
   * Text size variant for the heading (only applies to heading variant)
   */
  headingSize?: 'sm' | 'md' | 'lg'
  /**
   * Color variant for the stars
   */
  starVariant?: 'default' | 'primary' | 'muted'
  /**
   * Number of decimal places for rating display (default: 2)
   */
  decimalPlaces?: number
}

/**
 * RatingDisplay - A reusable shadcn UI-compatible component for displaying formatted ratings with stars
 * 
 * Formats ratings to 2 decimal places (configurable) and displays stars that reflect the rating value.
 * Can be used as a heading or inline display throughout the application.
 * 
 * @example
 * ```tsx
 * <RatingDisplay 
 *   rating={4.571428571428571} 
 *   reviewCount={42} 
 *   starSize={20}
 * />
 * ```
 * 
 * @example
 * ```tsx
 * <RatingDisplay 
 *   rating={4.5} 
 *   reviewCount={10} 
 *   variant="inline"
 *   starSize={16}
 * />
 * ```
 */
const RatingDisplay = React.forwardRef<HTMLDivElement, RatingDisplayProps>(
  (
    {
      rating,
      reviewCount,
      starSize = 20,
      showValue = false,
      showReviewCount = true,
      headingSize = 'md',
      variant = 'heading',
      starVariant = 'default',
      decimalPlaces = 2,
      className,
      ...props
    },
    ref
  ) => {
    // Format rating to specified decimal places
    const formattedRating = Number(rating.toFixed(decimalPlaces))
    
    // Clamp rating to valid range (0-5)
    const clampedRating = Math.min(Math.max(formattedRating, 0), 5)
    
    // Build the text content
    const ratingText = `${formattedRating} out of 5 stars`
    const reviewText = reviewCount 
      ? `from ${reviewCount} review${reviewCount !== 1 ? 's' : ''}`
      : ''
    const fullText = reviewText ? `${ratingText}, ${reviewText}` : ratingText

    const isClickable = !!props.onClick

    if (variant === 'inline') {
      return (
        <div
          ref={ref}
          className={cn(
            ratingDisplayVariants({ variant }),
            isClickable && 'cursor-pointer hover:opacity-80 transition-opacity',
            className
          )}
          {...props}
        >
          <StarRating 
            rating={clampedRating} 
            starSize={starSize} 
            showValue={showValue}
            starVariant={starVariant}
            decimalPlaces={decimalPlaces}
          />
          {showReviewCount && reviewCount && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-sm text-muted-foreground">
                {reviewCount} review{reviewCount !== 1 ? 's' : ''}
              </span>
            </>
          )}
        </div>
      )
    }

    return (
      <div
        ref={ref}
        className={cn(
          ratingDisplayVariants({ variant }),
          isClickable && 'cursor-pointer hover:opacity-80 transition-opacity',
          className
        )}
        {...props}
      >
        {/* Heading with formatted rating */}
        <h2 className={cn(headingSizeVariants({ size: headingSize }))}>
          {fullText}
        </h2>
        
        {/* Star rating display */}
        <div className="flex items-center gap-2">
          <StarRating 
            rating={clampedRating} 
            starSize={starSize} 
            showValue={showValue}
            starVariant={starVariant}
            decimalPlaces={decimalPlaces}
          />
          {showReviewCount && reviewCount && (
            <>
              <Separator orientation="vertical" className="h-4" />
              <span className="text-sm text-muted-foreground">
                {reviewCount} review{reviewCount !== 1 ? 's' : ''}
              </span>
            </>
          )}
        </div>
      </div>
    )
  }
)
RatingDisplay.displayName = 'RatingDisplay'

export { RatingDisplay, ratingDisplayVariants, headingSizeVariants }

