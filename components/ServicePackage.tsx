'use client'

import Image from 'next/image'
import { type ServicePackage as ServicePackageType } from '@/types'
import { cn } from '@/lib/utils'

interface ServicePackageProps {
  package: ServicePackageType
  selected?: boolean
  onSelect?: (pkg: ServicePackageType) => void
  className?: string
}

export function ServicePackage({
  package: pkg,
  selected = false,
  onSelect,
  className,
}: ServicePackageProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(pkg)}
      className={cn(
        'w-full text-left border-b border-border last:border-b-0 hover:bg-accent/50 transition-colors',
        selected && 'bg-accent',
        className
      )}
    >
      <div className="flex gap-4 p-4">
        {/* Package Image */}
        {pkg.image && (
          <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden">
            <Image
              src={typeof pkg.image === 'string' ? pkg.image : pkg.image?.url || pkg.image_url || ''}
              alt={pkg.name}
              fill
              className="object-cover"
              sizes="96px"
            />
          </div>
        )}

        {/* Package Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {pkg.name}
          </h3>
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
    </button>
  )
}

