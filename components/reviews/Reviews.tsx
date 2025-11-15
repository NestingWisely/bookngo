'use client'

import { useState, useEffect } from 'react'
import { type Review, type Service } from '@/types'
import { Button } from '@/components/ui/button'
import { RatingDisplay } from './RatingDisplay'
import { ReviewList } from './ReviewList'
import { cn } from '@/lib/utils'

export interface ReviewsProps {
  service: Service
  reviews?: Review[]
  showAll?: boolean
  className?: string
  /**
   * Whether the current user is the service provider (can reply to reviews)
   */
  isServiceProvider?: boolean
  /**
   * Callback when host reply is submitted
   */
  onHostReply?: (reviewId: string, reply: string) => Promise<void>
  /**
   * Callback when "Show all reviews" button is clicked
   * If provided, opens the reviews modal instead of showing all reviews on the page
   */
  onShowAllClick?: () => void
}

/**
 * Reviews - Enterprise-grade review display component
 * Now uses reusable review components internally
 */
export function Reviews({
  service,
  reviews = [],
  showAll = false,
  className,
  isServiceProvider = false,
  onHostReply,
  onShowAllClick,
}: ReviewsProps) {
  const [showAllReviews, setShowAllReviews] = useState(showAll)

  // Sync state when prop changes
  useEffect(() => {
    setShowAllReviews(showAll)
  }, [showAll])

  const displayedReviews = showAllReviews ? reviews : reviews.slice(0, 2)

  const handleHostReply = async (reviewId: string, reply: string) => {
    if (onHostReply) {
      await onHostReply(reviewId, reply)
    } else {
      // Default implementation using API
      const response = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ host_reply: reply }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to submit host reply')
      }
    }
  }

  return (
    <section className={cn('space-y-6', className)}>
      {/* Section Header */}
      {service.rating && service.reviewCount ? (
        <RatingDisplay
          rating={service.rating}
          reviewCount={service.reviewCount}
          starSize={20}
          headingSize="md"
          variant="heading"
          onClick={onShowAllClick}
          role={onShowAllClick ? 'button' : undefined}
          tabIndex={onShowAllClick ? 0 : undefined}
          aria-label={onShowAllClick ? `View all ${service.reviewCount} reviews` : undefined}
        />
      ) : (
        <h2
          className="text-[22px] font-semibold leading-[26px] text-foreground mb-2"
          style={{ fontSize: '22px', fontWeight: 600, lineHeight: '26px' }}
        >
          Reviews
        </h2>
      )}

      {/* Review List */}
      {displayedReviews.length > 0 ? (
        <ReviewList
          reviews={displayedReviews}
          isServiceProvider={isServiceProvider}
          onHostReply={handleHostReply}
          showAll={true}
          maxTextLength={200}
        />
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No reviews yet. Be the first to review this service!
          </p>
        </div>
      )}

      {/* Show All Reviews Button */}
      {!showAllReviews && reviews.length > 2 && (
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            className="rounded-lg"
            onClick={() => {
              if (onShowAllClick) {
                onShowAllClick()
              } else {
                setShowAllReviews(true)
              }
            }}
          >
            Show all {reviews.length} reviews
          </Button>
          <Button variant="ghost" className="text-sm">
            Learn how reviews work
          </Button>
        </div>
      )}
    </section>
  )
}

