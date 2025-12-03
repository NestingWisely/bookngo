'use client'

import { useState } from 'react'
import { type ServicePackage as ServicePackageType, type User } from '@/types'
import { cn } from '@/lib/utils'
import { ServicePackage } from '@/components/ServicePackage'
import { PackageModal } from './PackageModal'
import { useSelectedPackage } from './ServiceDetailPageClient'

export interface ServicePackageSelectorProps {
  /**
   * Available service packages
   */
  packages: ServicePackageType[]
  /**
   * Currently selected package ID
   */
  selectedPackageId?: string
  /**
   * Callback when package is selected
   */
  onPackageSelect?: (pkg: ServicePackageType) => void
  /**
   * Service provider/user information (replaces host)
   */
  user?: User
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
  user,
  serviceTitle,
  className,
}: ServicePackageSelectorProps) {
  const [modalOpen, setModalOpen] = useState(false)
  const [viewingPackage, setViewingPackage] = useState<ServicePackageType | null>(null)
  const { selectedPackage, setSelectedPackage } = useSelectedPackage()

  if (packages.length === 0) {
    return null
  }

  const handlePackageClick = (pkg: ServicePackageType) => {
    setViewingPackage(pkg)
    setModalOpen(true)
  }

  const handleModalPackageSelect = (pkg: ServicePackageType) => {
    setSelectedPackage(pkg)
    setViewingPackage(pkg)
    onPackageSelect?.(pkg)
  }

  return (
    <>
      <div className={cn('space-y-0 border border-border rounded-lg overflow-hidden', className)}>
        {packages.map((pkg) => {
          const isSelected = selectedPackage?.id === pkg.id || selectedPackageId === pkg.id

          return (
            <ServicePackage
              key={pkg.id}
              package={pkg}
              selected={isSelected}
              onSelect={handlePackageClick}
              showCheckIcon={true}
            />
          )
        })}
      </div>

      {/* Package Modal */}
      <PackageModal
        packages={packages}
        selectedPackage={viewingPackage}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onPackageSelect={handleModalPackageSelect}
        user={user}
        serviceTitle={serviceTitle}
      />
    </>
  )
}

