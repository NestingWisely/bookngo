'use client'

import Image from 'next/image'
import { Check } from 'lucide-react'
import { type ServicePackage as ServicePackageType } from '@/types'
import { cn } from '@/lib/utils'

interface ServicePackageProps {
  package: ServicePackageType
  selected?: boolean
  onSelect?: (pkg: ServicePackageType) => void
  className?: string
  /**
   * Whether to show the check icon when selected
   * @default true
   */
  showCheckIcon?: boolean
}

export function ServicePackage({
  package: pkg,
  selected = false,
  onSelect,
  className,
  showCheckIcon = true,
}: ServicePackageProps) {
  const imageUrl =
    typeof pkg.image === 'string'
      ? pkg.image
      : pkg.image?.url || pkg.image_url || null

  const content = (
    <div className="flex gap-4 p-4">
      {/* Package Image */}
      {imageUrl ? (
        <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
          <Image
            src={imageUrl}
            alt={pkg.name}
            fill
            className="object-cover"
            sizes="96px"
          />
        </div>
      ) : null}

      {/* Package Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg font-semibold text-foreground">
            {pkg.name}
          </h3>
          {selected && showCheckIcon && (
            <Check className="h-5 w-5 text-primary flex-shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="text-base font-semibold text-foreground">
            ${pkg.price}
          </span>
          <span className="text-sm text-muted-foreground">
            / {pkg.priceUnit}
          </span>
          {pkg.duration && (
            <>
              <span className="text-sm text-muted-foreground">·</span>
              <span className="text-sm text-muted-foreground">
                {pkg.duration}
              </span>
            </>
          )}
        </div>
        {pkg.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {pkg.description}
          </p>
        )}
      </div>
    </div>
  )

  // If onSelect is provided, render as button (interactive)
  if (onSelect) {
    return (
      <button
        type="button"
        onClick={() => onSelect(pkg)}
        className={cn(
          'w-full text-left border-b border-border last:border-b-0 hover:bg-accent/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-inset',
          selected && 'bg-accent',
          className
        )}
        aria-label={`View ${pkg.name} package details`}
        aria-pressed={selected}
      >
        {content}
      </button>
    )
  }

  // Otherwise render as div (read-only)
  return (
    <div
      className={cn(
        'w-full border-b border-border last:border-b-0',
        selected && 'bg-accent',
        className
      )}
    >
      {content}
    </div>
  )
}

