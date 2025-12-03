'use client'

import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { CheckCircle2, Shield, Award, Clock, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'

export type VerificationType =
  | 'identity'
  | 'email'
  | 'phone'
  | 'background-check'
  | 'professional'
  | 'insurance'
  | 'licensed'
  | 'vetted'
  | 'response-time'
  | 'location'

export interface VerificationBadgeProps {
  type: VerificationType
  label?: string
  verified?: boolean
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

const verificationConfig: Record<
  VerificationType,
  { icon: React.ComponentType<{ className?: string }>; defaultLabel: string }
> = {
  identity: { icon: CheckCircle2, defaultLabel: 'Identity verified' },
  email: { icon: CheckCircle2, defaultLabel: 'Email verified' },
  phone: { icon: CheckCircle2, defaultLabel: 'Phone verified' },
  'background-check': { icon: Shield, defaultLabel: 'Background checked' },
  professional: { icon: Award, defaultLabel: 'Professional' },
  insurance: { icon: Shield, defaultLabel: 'Insured' },
  licensed: { icon: Award, defaultLabel: 'Licensed' },
  vetted: { icon: Shield, defaultLabel: 'Vetted' },
  'response-time': { icon: Clock, defaultLabel: 'Quick response' },
  location: { icon: MapPin, defaultLabel: 'Location verified' },
}

const sizeClasses = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-xs px-2.5 py-0.5',
  lg: 'text-sm px-3 py-1',
}

const iconSizeClasses = {
  sm: 'h-3 w-3',
  md: 'h-3.5 w-3.5',
  lg: 'h-4 w-4',
}

/**
 * VerificationBadge - Reusable component for displaying verification badges
 * Uses shadcn UI Badge component for consistent theming
 * 
 * @example
 * ```tsx
 * <VerificationBadge type="identity" verified={true} />
 * <VerificationBadge type="background-check" label="Background checked" />
 * ```
 */
export function VerificationBadge({
  type,
  label,
  verified = true,
  className,
  size = 'md',
}: VerificationBadgeProps) {
  const config = verificationConfig[type]
  const Icon = config.icon
  const displayLabel = label || config.defaultLabel

  if (!verified) {
    return null
  }

  return (
    <Badge
      variant="secondary"
      className={cn(
        'inline-flex items-center gap-1.5 bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800',
        sizeClasses[size],
        className
      )}
    >
      <Icon className={cn(iconSizeClasses[size])} />
      <span>{displayLabel}</span>
    </Badge>
  )
}

