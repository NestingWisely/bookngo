'use client'

import { useState } from 'react'
import { type Service, type ServicePackage } from '@/types'
import { Button } from '@/components/ui/button'
import { ServicePackage as ServicePackageComponent } from '@/components/ServicePackage'
import { cn } from '@/lib/utils'

interface BookingCardProps {
  service: Service
  packages?: ServicePackage[]
  selectedPackageId?: string
  onPackageSelect?: (pkg: ServicePackage) => void
  onReserve?: () => void
  className?: string
}

export function BookingCard({
  service,
  packages = [],
  selectedPackageId,
  onPackageSelect,
  onReserve,
  className,
}: BookingCardProps) {
  const [selectedPackage, setSelectedPackage] = useState<string | undefined>(
    selectedPackageId || packages[0]?.id
  )

  const handlePackageSelect = (pkg: ServicePackage) => {
    setSelectedPackage(pkg.id)
    onPackageSelect?.(pkg)
  }

  const isAvailable = service.availability === 'available'
  const cancellationPolicy = service.cancellationPolicy

  return (
    <div
      className={cn(
        'border border-border rounded-[12px] shadow-sm bg-card p-6',
        'lg:sticky lg:top-[80px] lg:self-start',
        className
      )}
      style={{ maxHeight: 'calc(100vh - 160px)' }}
    >
      {/* Cancellation Policy Banner */}
      {cancellationPolicy && (
        <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <p className="text-sm text-foreground">
                {cancellationPolicy.type === 'free' && 'Free cancellation'}
                {cancellationPolicy.type === 'moderate' && 'Moderate cancellation'}
                {cancellationPolicy.type === 'strict' && 'Strict cancellation'}
                {cancellationPolicy.daysBefore && (
                  <> · Up to {cancellationPolicy.daysBefore} day{cancellationPolicy.daysBefore !== 1 ? 's' : ''} before start time</>
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Availability Status */}
      <div className="mb-4">
        {!isAvailable && (
          <div className="mb-2">
            <p className="text-sm font-semibold text-destructive">
              No availability
            </p>
          </div>
        )}
      </div>

      {/* Service Packages */}
      {packages.length > 0 && (
        <div className="mb-6 border border-border rounded-lg overflow-hidden max-h-[400px] overflow-y-auto">
          {packages.map((pkg) => (
            <ServicePackageComponent
              key={pkg.id}
              package={pkg}
              selected={selectedPackage === pkg.id}
              onSelect={handlePackageSelect}
            />
          ))}
        </div>
      )}

      {/* Reserve Button */}
      <Button
        className="w-full h-12 rounded-lg font-semibold text-base"
        disabled={!isAvailable}
        onClick={onReserve}
      >
        {isAvailable ? 'Reserve' : 'Not Available'}
      </Button>

      {/* Customization Note */}
      {packages.length > 0 && (
        <p className="mt-4 text-xs text-center text-muted-foreground">
          You can message {service.user?.first_name && service.user?.last_name ? `${service.user.first_name} ${service.user.last_name}` : service.user?.email || 'the service provider'} to customize or make changes.
        </p>
      )}
    </div>
  )
}

