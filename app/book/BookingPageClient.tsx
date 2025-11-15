'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ServicePackage } from '@/components/ServicePackage'
import { PackageModal } from '@/components/service-detail'
import { type ServicePackage as ServicePackageType, type Host, type Service } from '@/types'

interface BookingPageClientProps {
  service: Service
  packages: ServicePackageType[]
  selectedPackage: ServicePackageType
  host?: Host
}

export function BookingPageClient({
  service,
  packages,
  selectedPackage,
  host,
}: BookingPageClientProps) {
  const router = useRouter()
  const [modalOpen, setModalOpen] = useState(false)
  const [viewingPackage, setViewingPackage] = useState<ServicePackageType>(selectedPackage)

  // Update viewingPackage when selectedPackage changes (e.g., from URL change)
  useEffect(() => {
    setViewingPackage(selectedPackage)
  }, [selectedPackage.id])

  const handlePackageClick = (pkg: ServicePackageType) => {
    setViewingPackage(selectedPackage) // Always start with the currently selected package
    setModalOpen(true)
  }

  const handleModalPackageSelect = (pkg: ServicePackageType) => {
    // Only update URL if it's a different package
    if (pkg.id !== selectedPackage.id) {
      const params = new URLSearchParams(window.location.search)
      params.set('packageId', pkg.id)
      router.push(`/book?${params.toString()}`)
    }
    setModalOpen(false)
  }

  const handleModalPackageView = (pkg: ServicePackageType) => {
    // When user clicks on a different package in "Other options", just change viewing package
    setViewingPackage(pkg)
  }

  return (
    <>
      {/* Package Info - Using reusable ServicePackage component */}
      <div>
        <h3 className="text-base font-semibold text-foreground mb-3">
          Selected Package
        </h3>
        <ServicePackage
          package={selectedPackage}
          selected={true}
          showCheckIcon={false}
          onSelect={handlePackageClick}
        />
      </div>

      {/* Package Modal */}
      <PackageModal
        packages={packages}
        selectedPackage={viewingPackage}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onPackageSelect={handleModalPackageSelect}
        onPackageView={handleModalPackageView}
        host={host || service.host}
        serviceTitle={service.title}
      />
    </>
  )
}

