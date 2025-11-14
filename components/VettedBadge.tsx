'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Shield } from 'lucide-react'

interface VettedBadgeProps {
  serviceType?: string
  description?: string
  learnMoreLink?: string
  onReportListing?: () => void
  className?: string
}

export function VettedBadge({
  serviceType = 'Services',
  description = 'Services are evaluated for their professional experience, portfolio of strong work, and reputation for excellence.',
  learnMoreLink,
  onReportListing,
  className,
}: VettedBadgeProps) {
  return (
    <div
      className={cn(
        'flex flex-col md:flex-row items-start md:items-center justify-between gap-4 p-6 bg-muted/50 rounded-lg border border-border',
        className
      )}
    >
      <div className="flex items-start gap-4">
        <Shield className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
        <div className="space-y-2">
          <h3 className="text-base font-semibold text-foreground">
            {serviceType} on bookNgo are vetted for quality
          </h3>
          <p className="text-sm text-muted-foreground">{description}</p>
          {learnMoreLink && (
            <Link
              href={learnMoreLink}
              className="text-sm text-primary hover:underline inline-block"
            >
              Learn more
            </Link>
          )}
        </div>
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={onReportListing}
        className="text-sm"
      >
        Report this listing
      </Button>
    </div>
  )
}

