'use client'

import { useState } from 'react'
import { Reviews } from './Reviews'
import { ReviewsModal } from './ReviewsModal'
import { type Service, type Review } from '@/types'

export interface ReviewsClientProps {
  service: Service
  reviews?: Review[]
  isServiceProvider?: boolean
  onHostReply?: (reviewId: string, reply: string) => Promise<void>
  className?: string
}

/**
 * ReviewsClient - Client wrapper for Reviews component that manages the reviews modal
 */
export function ReviewsClient({
  service,
  reviews = [],
  isServiceProvider = false,
  onHostReply,
  className,
}: ReviewsClientProps) {
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false)

  const handleShowAllClick = () => {
    setIsReviewsModalOpen(true)
  }

  return (
    <>
      <Reviews
        service={service}
        reviews={reviews}
        isServiceProvider={isServiceProvider}
        onHostReply={onHostReply}
        onShowAllClick={handleShowAllClick}
        className={className}
      />
      {reviews.length > 0 && (
        <ReviewsModal
          open={isReviewsModalOpen}
          onOpenChange={setIsReviewsModalOpen}
          service={service}
          reviews={reviews}
          isServiceProvider={isServiceProvider}
          batchSize={10}
        />
      )}
    </>
  )
}

