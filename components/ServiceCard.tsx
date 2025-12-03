'use client'

import * as React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart } from 'lucide-react'
import { type Service, type CardConfig } from '@/types'
import { cn } from '@/lib/utils'

interface ServiceCardProps {
  service: Service
  cardConfig?: CardConfig
  onServiceClick?: (service: Service) => void
  onWishlistClick?: (service: Service) => void
  showWishlist?: boolean
  showRating?: boolean
  href?: string
  className?: string
  /**
   * Optional slot for rendering content in the top-right corner of the image
   * This allows for custom actions buttons, menus, etc.
   */
  topRightSlot?: React.ReactNode
}

export function ServiceCard({
  service,
  cardConfig,
  onServiceClick,
  onWishlistClick,
  showWishlist = true,
  showRating = true,
  href,
  className,
  topRightSlot,
}: ServiceCardProps) {
  const borderRadius = cardConfig?.borderRadius || 12

  const cardContent = (
    <div
      className={cn(
        'relative w-full flex flex-col overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 group bg-card rounded-lg shadow-sm',
        className
      )}
      style={{
        borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
      }}
      onClick={() => onServiceClick?.(service)}
    >
      {/* Service Image - 16:9 Aspect Ratio */}
      <div
        className="relative w-full overflow-hidden bg-muted"
        style={{
          aspectRatio: '16 / 9',
          borderTopLeftRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
          borderTopRightRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
        }}
      >
        {service.image?.url || service.image_url ? (
          <Image
            src={service.image?.url || service.image_url || ''}
            alt={service.title}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <span className="text-muted-foreground text-sm">No image</span>
          </div>
        )}
        {/* Top Right Slot (for actions, etc.) */}
        {topRightSlot && (
          <div className="absolute top-2 right-2 z-20">
            {topRightSlot}
          </div>
        )}
        
        {/* Wishlist Button */}
        {showWishlist && !topRightSlot && (
          <button
            type="button"
            className="absolute top-2 right-2 h-8 w-8 rounded-full bg-background/90 hover:bg-background shadow-sm opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10 border border-border"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              onWishlistClick?.(service)
            }}
          >
            <Heart className="h-4 w-4 text-foreground" />
          </button>
        )}
      </div>

      {/* Service Info */}
      <div className="p-4 flex flex-col">
        <h3 className="font-semibold text-base text-card-foreground mb-2 line-clamp-2 h-12">
          {service.title}
        </h3>
        <div className="flex items-center gap-1 mb-2">
          <span className="text-base font-semibold text-card-foreground">
            From ${service.price}
          </span>
          <span className="text-sm text-muted-foreground">/ {service.priceUnit}</span>
        </div>
        {showRating && service.rating && (
          <div className="flex items-center gap-1">
            <span className="text-sm font-semibold text-card-foreground">
              {service.rating}
            </span>
            <span className="text-sm text-muted-foreground">
              {service.reviewCount ? `(${service.reviewCount})` : ''}
            </span>
          </div>
        )}
      </div>
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block">
        {cardContent}
      </Link>
    )
  }

  return cardContent
}

