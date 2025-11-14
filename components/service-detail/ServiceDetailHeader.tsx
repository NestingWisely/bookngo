'use client'

import Link from 'next/link'
import { Share2, Heart } from 'lucide-react'
import { type Service, type Host } from '@/types'
import { Button } from '@/components/ui/button'
import { StarRating } from '@/components/reviews'
import { UserInfoCard } from '@/components/UserInfoCard'
import { cn } from '@/lib/utils'

export interface ServiceDetailHeaderProps {
  /**
   * The service data
   */
  service: Service
  /**
   * The host data
   */
  host?: Host
  /**
   * Callback when share button is clicked
   */
  onShare?: () => void
  /**
   * Callback when save/wishlist button is clicked
   */
  onSave?: () => void
  /**
   * Callback when reviews link is clicked
   */
  onReviewsClick?: () => void
  /**
   * Whether the service is saved to wishlist
   */
  isSaved?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ServiceDetailHeader - Reusable header component for service detail pages
 * Matches Airbnb service detail page design exactly
 * 
 * @example
 * ```tsx
 * <ServiceDetailHeader
 *   service={service}
 *   host={host}
 *   onShare={() => handleShare()}
 *   onSave={() => handleSave()}
 *   isSaved={isSaved}
 * />
 * ```
 */
export function ServiceDetailHeader({
  service,
  host,
  onShare,
  onSave,
  onReviewsClick,
  isSaved = false,
  className,
}: ServiceDetailHeaderProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {/* Host Info and Actions */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {host && (
            <UserInfoCard
              host={host}
              avatarSize="md"
              showRole={false}
              clickable={true}
              padding="none"
              showBorder={false}
              className="mb-0"
            />
          )}
        </div>

        {/* Share and Save Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full border border-border hover:bg-accent"
            onClick={onShare}
            aria-label="Share service"
          >
            <Share2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full border border-border hover:bg-accent"
            onClick={onSave}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          >
            <Heart
              className={cn(
                'h-4 w-4 transition-colors',
                isSaved && 'fill-primary text-primary'
              )}
            />
          </Button>
        </div>
      </div>

      {/* Service Title */}
      <h1 className="text-[26px] font-semibold leading-[32px] text-foreground">
        {service.title}
      </h1>

      {/* Service Description */}
      {service.fullDescription && (
        <p className="text-base leading-6 text-foreground">
          {service.fullDescription}
        </p>
      )}

      {/* Rating and Service Type */}
      <div className="flex flex-wrap items-center gap-2">
        {service.rating && (
          <button
            type="button"
            className="flex items-center gap-1 hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded"
            aria-label={`Rated ${service.rating} out of 5 stars`}
          >
            <StarRating rating={service.rating} starSize={16} />
            {service.reviewCount && (
              <>
                <span className="text-sm text-muted-foreground">·</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onReviewsClick?.()
                  }}
                  className="text-sm text-muted-foreground hover:text-foreground underline cursor-pointer transition-colors"
                  aria-label={`View ${service.reviewCount} reviews`}
                >
                  {service.reviewCount} review{service.reviewCount !== 1 ? 's' : ''}
                </button>
              </>
            )}
          </button>
        )}
        {service.serviceType && (
          <>
            {service.rating && (
              <span className="text-sm text-muted-foreground">·</span>
            )}
            <span className="text-sm text-muted-foreground">
              {service.serviceType}
            </span>
          </>
        )}
      </div>

      {/* Service Location */}
      {service.serviceLocation && (
        <div className="text-sm text-muted-foreground">
          {service.serviceLocation}
        </div>
      )}
    </div>
  )
}

