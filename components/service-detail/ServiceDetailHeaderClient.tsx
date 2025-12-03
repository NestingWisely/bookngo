'use client'

import { useState } from 'react'
import { ServiceDetailHeader } from './ServiceDetailHeader'
import { ReviewsModal } from '@/components/reviews/ReviewsModal'
import { type Service, type User, type Review } from '@/types'

export interface ServiceDetailHeaderClientProps {
  service: Service
  user?: User
  isSaved?: boolean
  reviews?: Review[]
  onShare?: () => void
  onSave?: () => void
  showUserInfo?: boolean
  showTitle?: boolean
  className?: string
}

/**
 * Client wrapper for ServiceDetailHeader to handle browser APIs
 */
export function ServiceDetailHeaderClient({
  service,
  user,
  isSaved,
  reviews = [],
  onShare,
  onSave,
  showUserInfo = true,
  showTitle = true,
  className,
}: ServiceDetailHeaderClientProps) {
  const [isReviewsModalOpen, setIsReviewsModalOpen] = useState(false)

  const handleShare = async () => {
    if (onShare) {
      onShare()
      return
    }

    // Default share implementation
    if (typeof window !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: service.title,
          text: service.description || service.fullDescription,
          url: window.location.href,
        })
      } catch (err) {
        // User cancelled or error occurred
        console.error('Share failed:', err)
      }
    } else if (typeof window !== 'undefined') {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href)
        // You could show a toast notification here
      } catch (err) {
        console.error('Copy to clipboard failed:', err)
      }
    }
  }

  const handleReviewsClick = () => {
    if (service.reviewCount && service.reviewCount > 0) {
      setIsReviewsModalOpen(true)
    }
  }

  return (
    <>
      <ServiceDetailHeader
        service={service}
        user={user}
        isSaved={isSaved}
        onShare={handleShare}
        onSave={onSave}
        onReviewsClick={handleReviewsClick}
        showUserInfo={showUserInfo}
        showTitle={showTitle}
        className={className}
      />
      {reviews.length > 0 && (
        <ReviewsModal
          open={isReviewsModalOpen}
          onOpenChange={setIsReviewsModalOpen}
          service={service}
          reviews={reviews}
          isServiceProvider={false}
          batchSize={10}
        />
      )}
    </>
  )
}

