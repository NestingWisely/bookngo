'use client'

import { useState, useEffect } from 'react'
import { type Review } from '@/types'
import { ReviewItem } from './ReviewItem'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface ReviewListProps {
  /**
   * Array of reviews to display
   */
  reviews: Review[]
  /**
   * Whether the current user is the service provider (can reply)
   */
  isServiceProvider?: boolean
  /**
   * Callback when host reply is submitted
   */
  onHostReply?: (reviewId: string, reply: string) => Promise<void>
  /**
   * Maximum number of reviews to display initially
   */
  initialDisplayCount?: number
  /**
   * Whether to show all reviews by default
   */
  showAll?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Maximum length before truncating review text
   */
  maxTextLength?: number
  /**
   * Empty state message
   */
  emptyMessage?: string
  /**
   * Service provider name
   */
  providerName?: string
  /**
   * Service provider avatar URL
   */
  providerAvatarUrl?: string
  /**
   * Service provider profile link
   */
  providerProfileLink?: string
}

/**
 * ReviewList - A reusable component for displaying a list of reviews
 * 
 * @example
 * ```tsx
 * <ReviewList
 *   reviews={reviews}
 *   isServiceProvider={true}
 *   onHostReply={async (id, reply) => {
 *     await submitHostReply(id, reply)
 *   }}
 *   initialDisplayCount={5}
 * />
 * ```
 */
export function ReviewList({
  reviews,
  isServiceProvider = false,
  onHostReply,
  initialDisplayCount = 10,
  showAll = false,
  className,
  maxTextLength = 200,
  emptyMessage = 'No reviews yet. Be the first to review this service!',
  providerName,
  providerAvatarUrl,
  providerProfileLink,
}: ReviewListProps) {
  const [displayCount, setDisplayCount] = useState(
    showAll ? reviews.length : Math.min(initialDisplayCount, reviews.length)
  )

  // Update displayCount when reviews change and showAll is true
  useEffect(() => {
    if (showAll) {
      setDisplayCount(reviews.length)
    }
  }, [reviews.length, showAll])

  const displayedReviews = reviews.slice(0, displayCount)
  const hasMore = reviews.length > displayCount

  if (reviews.length === 0) {
    return (
      <div className={cn('text-center py-12', className)}>
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {displayedReviews.map((review) => (
        <ReviewItem
          key={review.id}
          review={review}
          isServiceProvider={isServiceProvider}
          onHostReply={onHostReply}
          maxTextLength={maxTextLength}
          providerName={providerName}
          providerAvatarUrl={providerAvatarUrl}
          providerProfileLink={providerProfileLink}
        />
      ))}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={() => setDisplayCount(reviews.length)}
            className="rounded-lg"
          >
            Show all {reviews.length} reviews
          </Button>
        </div>
      )}
    </div>
  )
}

