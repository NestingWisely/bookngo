'use client'

import { useState } from 'react'
import Image from 'next/image'
import { type ServicePackage, type Host } from '@/types'
import { cn } from '@/lib/utils'
import { Check } from 'lucide-react'
import { PackageModal } from './PackageModal'

export interface ServicePackageSelectorProps {
  /**
   * Available service packages
   */
  packages: ServicePackage[]
  /**
   * Currently selected package ID
   */
  selectedPackageId?: string
  /**
   * Callback when package is selected
   */
  onPackageSelect?: (pkg: ServicePackage) => void
  /**
   * Service provider/host information
   */
  host?: Host
  /**
   * Service title
   */
  serviceTitle?: string
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ServicePackageSelector - Reusable package selector component
 * Matches Airbnb service detail page design exactly
 * Opens a modal when a package is clicked
 * 
 * @example
 * ```tsx
 * <ServicePackageSelector
 *   packages={packages}
 *   selectedPackageId={selectedId}
 *   onPackageSelect={(pkg) => setSelectedPackage(pkg)}
 * />
 * ```
 */
export function ServicePackageSelector({
  packages,
  selectedPackageId,
  onPackageSelect,
  host,
  serviceTitle,
  className,
}: ServicePackageSelectorProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)

  if (packages.length === 0) {
    return null
  }

  const handlePackageClick = (pkg: ServicePackage) => {
    setSelectedPackage(pkg)
    setModalOpen(true)
  }

  const handleModalPackageSelect = (pkg: ServicePackage) => {
    setSelectedPackage(pkg)
    onPackageSelect?.(pkg)
  }

  return (
    <>
      <div className={cn('space-y-0 border border-border rounded-lg overflow-hidden', className)}>
        {packages.map((pkg, index) => {
          const isSelected = selectedPackageId === pkg.id
          const isLast = index === packages.length - 1

          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => handlePackageClick(pkg)}
              className={cn(
                'w-full text-left border-b border-border last:border-b-0',
                'hover:bg-accent/50 transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-inset',
                isSelected && 'bg-accent',
                className
              )}
              aria-label={`View ${pkg.name} package details`}
              aria-pressed={isSelected}
            >
              <div className="flex gap-4 p-4">
                {/* Package Image */}
                {(() => {
                  const imageUrl =
                    typeof pkg.image === 'string'
                      ? pkg.image
                      : pkg.image?.url || pkg.image_url || null
                  return imageUrl ? (
                    <div className="relative w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                      <Image
                        src={imageUrl}
                        alt={pkg.name}
                        fill
                        className="object-cover"
                        sizes="96px"
                      />
                    </div>
                  ) : null
                })()}

                {/* Package Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-foreground">
                      {pkg.name}
                    </h3>
                    {isSelected && (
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
            </button>
          )
        })}
      </div>

      {/* Package Modal */}
      <PackageModal
        packages={packages}
        selectedPackage={selectedPackage}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onPackageSelect={handleModalPackageSelect}
        host={host}
        serviceTitle={serviceTitle}
      />
    </>
  )
}

