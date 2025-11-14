'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Share2, Heart } from 'lucide-react'
import { type Service, type Host } from '@/types'
import { Button } from '@/components/ui/button'
import { UserInfoCard } from '@/components/UserInfoCard'
import { cn } from '@/lib/utils'
import { Star } from 'lucide-react'

interface ServiceHeaderProps {
  service: Service
  host?: Host
  onShare?: () => void
  onSave?: () => void
  className?: string
}

export function ServiceHeader({
  service,
  host,
  onShare,
  onSave,
  className,
}: ServiceHeaderProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {/* Host Info and Actions */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          {host && (
            <UserInfoCard
              host={host}
              avatarSize="md"
              showRole={false}
              clickable={true}
              padding="none"
              showBorder={false}
              className="mb-0"
            />
          )}
        </div>

        {/* Share and Save Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full border border-border"
            onClick={onShare}
          >
            <Share2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-full border border-border"
            onClick={onSave}
          >
            <Heart
              className={cn(
                'h-4 w-4',
                service.isSaved ? 'fill-primary text-primary' : ''
              )}
            />
          </Button>
        </div>
      </div>

      {/* Service Title */}
      <h1 className="text-[26px] font-semibold leading-[32px] text-foreground" style={{ fontSize: '26px', fontWeight: 600, lineHeight: '32px' }}>
        {service.title}
      </h1>

      {/* Service Description */}
      {service.fullDescription && (
        <p className="text-base leading-6 text-foreground">
          {service.fullDescription}
        </p>
      )}

      {/* Rating and Service Type */}
      <div className="flex flex-wrap items-center gap-4">
        {service.rating && (
          <button
            type="button"
            className="flex items-center gap-1 hover:underline"
          >
            <Star className="h-4 w-4 fill-primary text-primary" />
            <span className="text-sm font-semibold text-foreground">
              {service.rating}
            </span>
            {service.reviewCount && (
              <>
                <span className="text-sm text-muted-foreground">·</span>
                <span className="text-sm text-muted-foreground">
                  {service.reviewCount} reviews
                </span>
              </>
            )}
          </button>
        )}
        {service.serviceType && (
          <span className="text-sm text-muted-foreground">
            {service.serviceType}
          </span>
        )}
      </div>

      {/* Service Location */}
      {service.serviceLocation && (
        <div className="text-sm text-muted-foreground">
          {service.serviceLocation}
        </div>
      )}
    </div>
  )
}

