'use client'

import Link from 'next/link'
import { Users, Accessibility, FileText } from 'lucide-react'
import {
  type GuestRequirements,
  type AccessibilityInfo,
  type CancellationPolicy,
} from '@/types'
import { cn } from '@/lib/utils'

export interface ThingsToKnowProps {
  /**
   * Guest requirements information
   */
  guestRequirements?: GuestRequirements
  /**
   * Accessibility information
   */
  accessibility?: AccessibilityInfo
  /**
   * Cancellation policy information
   */
  cancellationPolicy?: CancellationPolicy
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ThingsToKnow - Reusable things to know component
 * Matches Airbnb service detail page design exactly
 * 
 * @example
 * ```tsx
 * <ThingsToKnow
 *   guestRequirements={guestRequirements}
 *   accessibility={accessibility}
 *   cancellationPolicy={cancellationPolicy}
 * />
 * ```
 */
export function ThingsToKnow({
  guestRequirements,
  accessibility,
  cancellationPolicy,
  className,
}: ThingsToKnowProps) {
  const items = [
    {
      icon: Users,
      title: 'Guest requirements',
      description: guestRequirements?.description || 'No specific requirements',
      learnMore: undefined,
    },
    {
      icon: Accessibility,
      title: 'Accessibility',
      description: accessibility?.description || 'Message your host for details.',
      learnMore: accessibility?.learnMoreLink,
    },
    {
      icon: FileText,
      title: 'Cancellation policy',
      description:
        cancellationPolicy?.description ||
        'Cancel at least 1 day before the start time for a full refund.',
      learnMore: undefined,
    },
  ]

  return (
    <section className={cn('space-y-6', className)}>
      <h2 className="text-[22px] font-semibold leading-[26px] text-foreground">
        Things to know
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {items.map((item, index) => {
          const Icon = item.icon

          return (
            <div key={index} className="space-y-3">
              <div className="flex items-center gap-2">
                <Icon className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-base font-semibold text-foreground">
                  {item.title}
                </h3>
              </div>
              <p className="text-sm text-muted-foreground">
                {item.description}
              </p>
              {item.learnMore && (
                <Link
                  href={item.learnMore}
                  className="text-sm text-primary hover:underline inline-block"
                >
                  Learn more
                </Link>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}

