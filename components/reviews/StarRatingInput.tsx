'use client'

import { useState } from 'react'
import { Star } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

export interface StarRatingInputProps {
  /**
   * Current rating value (0-5)
   */
  value: number
  /**
   * Callback when rating changes
   */
  onChange: (rating: number) => void
  /**
   * Maximum number of stars (default: 5)
   */
  maxStars?: number
  /**
   * Size of the stars in pixels (default: 24)
   */
  size?: number
  /**
   * Whether the input is disabled
   */
  disabled?: boolean
  /**
   * Whether the input is required
   */
  required?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Label for the rating input
   */
  label?: string
  /**
   * Error message to display
   */
  error?: string
}

/**
 * StarRatingInput - A reusable component for selecting star ratings
 * 
 * @example
 * ```tsx
 * <StarRatingInput
 *   value={rating}
 *   onChange={setRating}
 *   label="Rating"
 *   required
 * />
 * ```
 */
export function StarRatingInput({
  value,
  onChange,
  maxStars = 5,
  size = 24,
  disabled = false,
  required = false,
  className,
  label,
  error,
}: StarRatingInputProps) {
  const [hoveredRating, setHoveredRating] = useState<number | null>(null)
  const [isFocused, setIsFocused] = useState(false)

  const displayRating = hoveredRating ?? value

  const handleStarClick = (rating: number) => {
    if (!disabled) {
      onChange(rating)
    }
  }

  const handleStarHover = (rating: number) => {
    if (!disabled) {
      setHoveredRating(rating)
    }
  }

  const handleMouseLeave = () => {
    if (!disabled) {
      setHoveredRating(null)
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && (
        <Label>
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
      )}
      <div
        className={cn(
          'flex items-center gap-1',
          disabled && 'opacity-50 cursor-not-allowed',
          error && 'border-destructive'
        )}
        onMouseLeave={handleMouseLeave}
        role="radiogroup"
        aria-label={label || 'Rating'}
        aria-required={required}
        aria-invalid={!!error}
      >
        {[...Array(maxStars)].map((_, index) => {
          const starValue = index + 1
          const isFilled = starValue <= displayRating

          return (
            <button
              key={index}
              type="button"
              disabled={disabled}
              onClick={() => handleStarClick(starValue)}
              onMouseEnter={() => handleStarHover(starValue)}
              onFocus={() => {
                setIsFocused(true)
                handleStarHover(starValue)
              }}
              onBlur={() => {
                setIsFocused(false)
                setHoveredRating(null)
              }}
              className={cn(
                'transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-sm',
                !disabled && 'cursor-pointer hover:scale-110',
                disabled && 'cursor-not-allowed'
              )}
              aria-label={`Rate ${starValue} out of ${maxStars} stars`}
              aria-pressed={starValue === value}
            >
              <Star
                className={cn(
                  'transition-colors',
                  isFilled
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'fill-muted text-muted'
                )}
                style={{ width: size, height: size }}
              />
            </button>
          )
        })}
        {value > 0 && (
          <span className="ml-2 text-sm text-muted-foreground">
            {value} out of {maxStars}
          </span>
        )}
      </div>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

