'use client'

import Link from 'next/link'
import { Award, Briefcase, GraduationCap } from 'lucide-react'
import { type User, type Qualification } from '@/types'
import { Button } from '@/components/ui/button'
import { UserInfoCard } from '@/components/UserInfoCard'
import { cn } from '@/lib/utils'

export interface QualificationsProps {
  /**
   * The user/service provider data (replaces host)
   */
  user?: User
  /**
   * List of qualifications
   */
  qualifications?: Qualification[]
  /**
   * Callback when message host button is clicked
   */
  onMessageHost?: () => void
  /**
   * Additional CSS classes
   */
  className?: string
}

const qualificationIcons = {
  experience: Award,
  highlight: Briefcase,
  education: GraduationCap,
}

/**
 * Qualifications - Reusable qualifications component
 * Matches Airbnb service detail page design exactly
 * 
 * @example
 * ```tsx
 * <Qualifications
 *   host={host}
 *   qualifications={qualifications}
 *   onMessageHost={() => handleMessage()}
 * />
 * ```
 */
export function Qualifications({
  user,
  qualifications = [],
  onMessageHost,
  className,
}: QualificationsProps) {
  const userName = user ? `${user.first_name} ${user.last_name}`.trim() : 'Service Provider'
  
  return (
    <section className={cn('space-y-6', className)}>
      <h2 className="text-[22px] font-semibold leading-[26px] text-foreground">
        My qualifications
      </h2>

      {/* User Profile */}
      {user && (
        <div className="space-y-4">
          <div className="flex items-start justify-between">
            <UserInfoCard
              user={user}
              avatarSize="lg"
              showRole={false}
              clickable={true}
              padding="none"
              showBorder={false}
              className="mb-0"
            />
            {user.id && (
              <Link
                href={`/users/${user.id}`}
                className="text-sm text-primary hover:underline focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded"
              >
                Go to full profile
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Qualification Items */}
      {qualifications.length > 0 && (
        <div className="space-y-4">
          {qualifications.map((qualification) => {
            const Icon =
              qualificationIcons[qualification.type || 'experience'] ||
              Award

            return (
              <div key={qualification.id} className="flex gap-4">
                <div className="flex-shrink-0 mt-1">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <h4 className="text-base font-semibold text-foreground mb-1">
                    {qualification.title}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {qualification.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Message User Button */}
      {user && (
        <div className="pt-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={onMessageHost}
          >
            Message {userName}
          </Button>
          <p className="mt-3 text-xs text-center text-muted-foreground">
            To help protect your payment, always use bookNgo to send money and
            communicate with service providers.
          </p>
        </div>
      )}
    </section>
  )
}

