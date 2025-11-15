'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { type Service, type ServicePackage } from '@/types'
import { cn } from '@/lib/utils'

export interface ServiceBookingCardProps {
  /**
   * Service information including packages and pricing
   */
  service: Service
  /**
   * Currently selected package (if any)
   */
  selectedPackage?: ServicePackage | null
  /**
   * Custom className for the card container
   */
  className?: string
  /**
   * Custom className for the content area
   */
  contentClassName?: string
  /**
   * Custom reserve button text
   * @default "Reserve"
   */
  reserveButtonText?: string
  /**
   * Custom handler for reserve button click
   * If not provided, defaults to navigating to /book page
   */
  onReserve?: (serviceId: string, packageId?: string) => void
  /**
   * Whether the card should be sticky at the bottom
   * @default true
   */
  sticky?: boolean
}

/**
 * ServiceBookingCard - Reusable booking card component using Shadcn UI
 * 
 * Displays service pricing and a reserve button. Automatically calculates
 * the lowest price when multiple packages are available.
 * 
 * @example
 * ```tsx
 * <ServiceBookingCard
 *   service={service}
 *   selectedPackage={selectedPackage}
 *   onReserve={(serviceId, packageId) => {
 *     // Custom reserve handler
 *   }}
 * />
 * ```
 */
export function ServiceBookingCard({
  service,
  selectedPackage,
  className,
  contentClassName,
  reserveButtonText = 'Reserve',
  onReserve,
  sticky = true,
}: ServiceBookingCardProps) {
  const router = useRouter()

  // Determine the price to display
  const displayPrice = selectedPackage
    ? selectedPackage.price
    : service.packages && service.packages.length > 0
      ? Math.min(...service.packages.map((pkg) => pkg.price))
      : service.price

  // Determine the price unit
  const priceUnit = selectedPackage
    ? selectedPackage.priceUnit
    : service.packages && service.packages.length > 0
      ? service.packages[0].priceUnit
      : service.priceUnit

  // Format price
  const formattedPrice = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(displayPrice)

  // Format price unit text
  const priceUnitText = priceUnit === 'group' ? 'group' : priceUnit === 'guest' ? 'guest' : priceUnit

  // Determine if we should show "From" prefix
  const showFromPrefix = !selectedPackage && service.packages && service.packages.length > 0

  const handleReserve = () => {
    if (onReserve) {
      onReserve(service.id, selectedPackage?.id)
    } else {
      const params = new URLSearchParams()
      params.set('serviceId', service.id)
      if (selectedPackage) {
        params.set('packageId', selectedPackage.id)
      }
      router.push(`/book?${params.toString()}`)
    }
  }

  return (
    <Card
      className={cn(
        'bg-muted/50 rounded-lg border border-border',
        sticky && 'lg:sticky lg:bottom-0',
        className
      )}
    >
      <CardContent className={cn('p-5', contentClassName)}>
        {/* Price and Button Section - Flex layout with button in top right */}
        <div className="flex items-start justify-between gap-4">
          {/* Price */}
          <div className="flex-1">
            <span
              className="text-[#222222] text-sm leading-[18px] font-semibold"
              aria-label={`${showFromPrefix ? 'From ' : ''}${formattedPrice}, per ${priceUnitText}`}
            >
              {showFromPrefix && <span className="font-normal">From&nbsp;</span>}
              <span>{formattedPrice}</span>
              &nbsp;
              <span className="font-normal">/ {priceUnitText}</span>
            </span>
          </div>

          {/* Reserve Button - Top Right */}
          <div className="flex-shrink-0">
            <Button
              type="button"
              onClick={handleReserve}
              className="w-[94px] h-10 rounded-lg text-sm font-semibold"
            >
              {reserveButtonText}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

