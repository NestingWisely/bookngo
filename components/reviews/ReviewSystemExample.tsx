'use client'

/**
 * ReviewSystemExample - Example usage of the enterprise review system
 * 
 * This component demonstrates how to use all the review components together.
 * You can use this as a reference for implementing reviews in your application.
 */

import { useState } from 'react'
import { type Review, type Service } from '@/types'
import { ReviewForm, ReviewList, StarRating } from './index'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export interface ReviewSystemExampleProps {
  /**
   * The service to display reviews for
   */
  service: Service
  /**
   * Initial reviews for the service
   */
  initialReviews?: Review[]
  /**
   * Current user ID (if authenticated)
   */
  userId?: string
  /**
   * Whether the current user is the service provider
   */
  isServiceProvider?: boolean
  /**
   * Callback when reviews are updated
   */
  onReviewsUpdate?: () => void
}

/**
 * Example implementation of the complete review system
 * 
 * @example
 * ```tsx
 * <ReviewSystemExample
 *   service={service}
 *   initialReviews={reviews}
 *   userId={currentUser?.id}
 *   isServiceProvider={currentUser?.id === service.host_id}
 *   onReviewsUpdate={() => refetchReviews()}
 * />
 * ```
 */
export function ReviewSystemExample({
  service,
  initialReviews = [],
  userId,
  isServiceProvider = false,
  onReviewsUpdate,
}: ReviewSystemExampleProps) {
  const [reviews, setReviews] = useState<Review[]>(initialReviews)
  const [showReviewForm, setShowReviewForm] = useState(false)

  const handleReviewSubmit = async (newReview: Review) => {
    // Add the new review to the list
    setReviews((prev) => [newReview, ...prev])
    setShowReviewForm(false)
    onReviewsUpdate?.()
  }

  const handleHostReply = async (reviewId: string, reply: string) => {
    try {
      const response = await fetch(`/api/reviews/${reviewId}/reply`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ host_reply: reply }),
      })

      if (!response.ok) {
        throw new Error('Failed to submit host reply')
      }

      const updatedReview = await response.json()
      
      // Update the review in the list
      setReviews((prev) =>
        prev.map((review) =>
          review.id === reviewId ? updatedReview : review
        )
      )
      onReviewsUpdate?.()
    } catch (error) {
      console.error('Error submitting host reply:', error)
      throw error
    }
  }

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0

  return (
    <div className="space-y-6">
      {/* Review Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Reviews</CardTitle>
          <CardDescription>
            {reviews.length > 0
              ? `${averageRating.toFixed(1)} out of 5 stars from ${reviews.length} review${reviews.length !== 1 ? 's' : ''}`
              : 'No reviews yet'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {reviews.length > 0 && (
            <div className="flex items-center gap-4 mb-4">
              <StarRating rating={averageRating} starSize={24} showValue />
              <span className="text-sm text-muted-foreground">
                Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviews List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Customer Reviews</CardTitle>
            {userId && (
              <Button
                variant="outline"
                onClick={() => setShowReviewForm(!showReviewForm)}
              >
                {showReviewForm ? 'Hide Form' : 'Write a Review'}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Review Form */}
          {showReviewForm && userId && (
            <div className="pb-6 border-b border-border">
              <ReviewForm
                serviceId={service.id}
                userId={userId}
                onSubmitSuccess={handleReviewSubmit}
                onSubmitError={(error) => {
                  console.error('Error submitting review:', error)
                  alert('Failed to submit review. Please try again.')
                }}
              />
            </div>
          )}

          {/* Reviews List */}
          {reviews.length > 0 ? (
            <ReviewList
              reviews={reviews}
              isServiceProvider={isServiceProvider}
              onHostReply={handleHostReply}
              initialDisplayCount={10}
            />
          ) : (
            <div className="py-12 text-center">
              <p className="text-muted-foreground mb-4">
                No reviews yet. Be the first to review this service!
              </p>
              {userId && !showReviewForm && (
                <Button onClick={() => setShowReviewForm(true)}>
                  Write the First Review
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

