'use client'

import { type LocationInfo } from '@/types'
import { cn } from '@/lib/utils'
import { MapPin } from 'lucide-react'

export interface LocationProps {
  /**
   * Location information
   */
  locationInfo?: LocationInfo
  /**
   * Callback when message host is clicked
   */
  onMessageHost?: () => void
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * Location - Reusable location component
 * Matches Airbnb service detail page design exactly
 * 
 * @example
 * ```tsx
 * <Location
 *   locationInfo={locationInfo}
 *   onMessageHost={() => handleMessage()}
 * />
 * ```
 */
export function Location({
  locationInfo,
  onMessageHost,
  className,
}: LocationProps) {
  if (!locationInfo) {
    return null
  }

  return (
    <section className={cn('space-y-4', className)}>
      <h2 className="text-[22px] font-semibold leading-[26px] text-foreground">
        I'll come to you
      </h2>

      {/* Service Areas */}
      {locationInfo.canComeToYou && locationInfo.serviceAreas && (
        <div>
          <p className="text-base text-foreground mb-2">
            I travel to guests in {locationInfo.serviceAreas.join(', ')}. To
            book in a different location, you can message me.
          </p>
        </div>
      )}

      {/* Come to Me Address */}
      {locationInfo.canComeToMe && locationInfo.address && (
        <div className="flex items-start gap-2 p-4 bg-muted/50 rounded-lg border border-border">
          <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-foreground mb-1">
              You can also come to me:
            </p>
            <p className="text-sm text-muted-foreground">
              {locationInfo.address}
              {locationInfo.city && `, ${locationInfo.city}`}
              {locationInfo.state && `, ${locationInfo.state}`}
              {locationInfo.zipCode && ` ${locationInfo.zipCode}`}
            </p>
          </div>
        </div>
      )}

      {/* Message Host Option */}
      {onMessageHost && (
        <p className="text-sm text-muted-foreground">
          Need a different location?{' '}
          <button
            type="button"
            onClick={onMessageHost}
            className="text-primary hover:underline"
          >
            Message the host
          </button>
        </p>
      )}
    </section>
  )
}

