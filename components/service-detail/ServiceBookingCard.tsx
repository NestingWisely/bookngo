'use client'

import { useState } from 'react'
import { type Service, type ServicePackage } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ServicePackageSelector } from './ServicePackageSelector'
import { cn } from '@/lib/utils'
import { Calendar } from 'lucide-react'

export interface ServiceBookingCardProps {
  /**
   * The service data
   */
  service: Service
  /**
   * Available service packages
   */
  packages?: ServicePackage[]
  /**
   * Currently selected package ID
   */
  selectedPackageId?: string
  /**
   * Callback when package is selected
   */
  onPackageSelect?: (pkg: ServicePackage) => void
  /**
   * Callback when reserve button is clicked
   */
  onReserve?: (selectedPackage?: ServicePackage) => void
  /**
   * Whether to show date picker
   */
  showDatePicker?: boolean
  /**
   * Callback when date picker is opened
   */
  onShowDates?: () => void
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ServiceBookingCard - Reusable booking card component for service detail pages
 * Matches Airbnb service detail page design exactly
 * Sticky positioning on desktop, full width on mobile
 * 
 * @example
 * ```tsx
 * <ServiceBookingCard
 *   service={service}
 *   packages={packages}
 *   onReserve={(pkg) => handleReserve(pkg)}
 *   onShowDates={() => openDatePicker()}
 * />
 * ```
 */
export function ServiceBookingCard({
  service,
  packages = [],
  selectedPackageId,
  onPackageSelect,
  onReserve,
  showDatePicker = false,
  onShowDates,
  className,
}: ServiceBookingCardProps) {
  const [selectedPackage, setSelectedPackage] = useState<string | undefined>(
    selectedPackageId || packages[0]?.id
  )

  const handlePackageSelect = (pkg: ServicePackage) => {
    setSelectedPackage(pkg.id)
    onPackageSelect?.(pkg)
  }

  const handleReserve = () => {
    const pkg = packages.find((p) => p.id === selectedPackage)
    onReserve?.(pkg)
  }

  const isAvailable = service.availability !== 'unavailable'
  const cancellationPolicy = service.cancellationPolicy
  const selectedPkg = packages.find((p) => p.id === selectedPackage)

  return (
    <Card
      className={cn(
        'border border-border rounded-[12px] shadow-sm bg-card',
        'lg:sticky lg:top-[80px] lg:self-start',
        className
      )}
    >
      <CardContent className="p-6">
        {/* Cancellation Policy Banner */}
        {cancellationPolicy && (
          <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border">
            <p className="text-sm text-foreground">
              {cancellationPolicy.type === 'free' && 'Free cancellation'}
              {cancellationPolicy.type === 'moderate' && 'Moderate cancellation'}
              {cancellationPolicy.type === 'strict' && 'Strict cancellation'}
              {cancellationPolicy.daysBefore && (
                <> · Up to {cancellationPolicy.daysBefore} day{cancellationPolicy.daysBefore !== 1 ? 's' : ''} before start time</>
              )}
            </p>
          </div>
        )}

        {/* Availability Status */}
        {!isAvailable && (
          <div className="mb-4">
            <p className="text-sm font-semibold text-destructive">
              No availability
            </p>
          </div>
        )}

        {/* Date Picker Button */}
        {showDatePicker && onShowDates && (
          <Button
            variant="outline"
            className="w-full mb-4 h-12 rounded-lg border-2"
            onClick={onShowDates}
            disabled={!isAvailable}
          >
            <Calendar className="mr-2 h-4 w-4" />
            Show dates
          </Button>
        )}

        {/* Service Packages */}
        {packages.length > 0 && (
          <div className="mb-6">
            <ServicePackageSelector
              packages={packages}
              selectedPackageId={selectedPackage}
              onPackageSelect={handlePackageSelect}
            />
          </div>
        )}

        {/* Reserve Button */}
        <Button
          className="w-full h-12 rounded-lg font-semibold text-base"
          disabled={!isAvailable || !selectedPackage}
          onClick={handleReserve}
        >
          {isAvailable ? 'Reserve' : 'Not Available'}
        </Button>

        {/* Customization Note */}
        {packages.length > 0 && (
          <p className="mt-4 text-xs text-center text-muted-foreground">
            You can message {service.host?.name || 'the host'} to customize or make changes.
          </p>
        )}

        {/* Price Summary (if package selected) */}
        {selectedPkg && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total</span>
              <span className="font-semibold text-foreground">
                ${selectedPkg.price} / {selectedPkg.priceUnit}
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

