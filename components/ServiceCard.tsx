'use client'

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
}: ServiceCardProps) {
  const defaultWidth = cardConfig?.width || 182.55
  const defaultHeight = cardConfig?.height || 215.41
  const borderRadius = cardConfig?.borderRadius || 20
  const imageHeight = typeof defaultHeight === 'number' 
    ? Math.floor(defaultHeight * 0.85) 
    : '85%'

  const cardContent = (
    <div
      className={cn(
        'relative overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 group',
        className
      )}
      style={{
        width: typeof defaultWidth === 'number' ? `${defaultWidth}px` : defaultWidth,
        minHeight: typeof defaultHeight === 'number' ? `${defaultHeight}px` : defaultHeight,
        borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
      }}
      onClick={() => onServiceClick?.(service)}
    >
      {/* Service Image */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          height: typeof imageHeight === 'number' ? `${imageHeight}px` : imageHeight,
          borderTopLeftRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
          borderTopRightRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
        }}
      >
        <Image
          src={service.image_url || service.image?.url || '/placeholder.png'}
          alt={service.title}
          fill
          className="object-cover group-hover:scale-110 transition-transform duration-300"
          sizes={`${defaultWidth}px`}
        />
        {/* Wishlist Button */}
        {showWishlist && (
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
      <div className="p-3 bg-card">
        <h3 className="font-semibold text-sm text-card-foreground mb-1 line-clamp-2">
          {service.title}
        </h3>
        <div className="flex items-center gap-1 mb-1">
          <span className="text-sm font-semibold text-card-foreground">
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

