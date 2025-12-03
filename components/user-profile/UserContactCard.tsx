'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Mail, Phone, MapPin, MessageSquare, Globe } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type User, type Profile } from '@/types'

export interface UserContactCardProps {
  user: User
  profile?: Profile
  showEmail?: boolean
  showPhone?: boolean
  onMessageClick?: () => void
  className?: string
}

/**
 * UserContactCard - Reusable component for displaying user contact information
 * Uses shadcn UI Card and Button components
 * 
 * @example
 * ```tsx
 * <UserContactCard
 *   user={user}
 *   showEmail={false}
 *   showPhone={true}
 *   onMessageClick={() => handleMessage()}
 * />
 * ```
 */
export function UserContactCard({
  user,
  profile,
  showEmail = false,
  showPhone = false,
  onMessageClick,
  className,
}: UserContactCardProps) {
  const contactItems: Array<{
    icon: React.ComponentType<{ className?: string }>
    label: string
    value?: string
    action?: () => void
  }> = []

  if (profile?.location) {
    contactItems.push({
      icon: MapPin,
      label: 'Location',
      value: profile.location,
    })
  }

  if (showEmail && user.email) {
    contactItems.push({
      icon: Mail,
      label: 'Email',
      value: user.email,
    })
  }

  if (showPhone && profile?.phone) {
    contactItems.push({
      icon: Phone,
      label: 'Phone',
      value: profile.phone,
    })
  }

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Contact Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {contactItems.map((item, index) => {
          const Icon = item.icon
          return (
            <React.Fragment key={item.label}>
              {index > 0 && <Separator />}
              <div className="flex items-start gap-3">
                <Icon className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {item.label}
                  </p>
                  {item.value && (
                    <p className="text-sm text-muted-foreground mt-1 break-words">
                      {item.value}
                    </p>
                  )}
                </div>
              </div>
            </React.Fragment>
          )
        })}

        {onMessageClick && (
          <>
            {contactItems.length > 0 && <Separator />}
            <Button
              onClick={onMessageClick}
              className="w-full"
              variant="default"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Send Message
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}

