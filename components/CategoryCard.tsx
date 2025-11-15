'use client'

import Image from 'next/image'
import Link from 'next/link'
import { type Category, type CardConfig } from '@/types'
import { cn } from '@/lib/utils'

interface CategoryCardProps {
  category: Category
  cardConfig?: CardConfig
  onCategoryClick?: (category: Category) => void
  href?: string
  className?: string
}

export function CategoryCard({
  category,
  cardConfig,
  onCategoryClick,
  href,
  className,
}: CategoryCardProps) {
  const defaultWidth = cardConfig?.width || 165.77
  const defaultHeight = cardConfig?.height || 207.5
  const borderRadius = cardConfig?.borderRadius || 4

  const cardContent = (
    <div
      className={cn(
        'relative overflow-hidden cursor-pointer transition-transform duration-200 hover:scale-105 group',
        className
      )}
      style={{
        width: typeof defaultWidth === 'number' ? `${defaultWidth}px` : defaultWidth,
        height: typeof defaultHeight === 'number' ? `${defaultHeight}px` : defaultHeight,
        borderRadius: typeof borderRadius === 'number' ? `${borderRadius}px` : borderRadius,
      }}
      onClick={() => onCategoryClick?.(category)}
    >
      {/* Category Image */}
      <div className="relative w-full h-full">
        {(() => {
          const imageUrl = category.image?.url || category.image_url
          return imageUrl ? (
            <Image
              src={imageUrl}
              alt={category.name}
              fill
              className="object-cover"
              sizes={`${defaultWidth}px`}
            />
          ) : (
            <div className="w-full h-full bg-muted flex items-center justify-center">
              <span className="text-muted-foreground text-xs font-medium">
                {category.name}
              </span>
            </div>
          )
        })()}
      </div>

      {/* Category Info Overlay */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/60 to-transparent">
        <div className="text-white">
          <div className="font-semibold text-sm mb-1">{category.name}</div>
          {category.status === 'coming-soon' ? (
            <div className="text-xs text-white/90">Coming soon</div>
          ) : category.count !== null ? (
            <div className="text-xs text-white/90">{category.count} available</div>
          ) : null}
        </div>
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

