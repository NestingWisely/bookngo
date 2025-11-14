'use client'

import Link from 'next/link'
import { type Host } from '@/types'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export interface UserInfoCardProps {
  /**
   * Host/service provider information
   */
  host?: Host
  /**
   * Optional title to display below the user info (e.g., service title)
   */
  title?: string
  /**
   * Avatar size - defaults to 'md' (48px)
   */
  avatarSize?: 'sm' | 'md' | 'lg'
  /**
   * Whether to show the role
   * @default true
   */
  showRole?: boolean
  /**
   * Whether to make the name clickable (links to profile if profileLink exists)
   * @default true
   */
  clickable?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Custom container padding
   */
  padding?: 'none' | 'sm' | 'md' | 'lg'
  /**
   * Whether to show a border at the bottom
   * @default false
   */
  showBorder?: boolean
}

/**
 * UserInfoCard - Reusable component for displaying user/host information
 * Uses shadcn UI components for theming consistency
 * 
 * @example
 * ```tsx
 * <UserInfoCard
 *   host={host}
 *   title="Service Title"
 *   avatarSize="md"
 *   showRole={true}
 * />
 * ```
 */
export function UserInfoCard({
  host,
  title,
  avatarSize = 'md',
  showRole = true,
  clickable = true,
  className,
  padding = 'md',
  showBorder = false,
}: UserInfoCardProps) {
  const getHostInitials = (name?: string) => {
    if (!name) return 'H'
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const avatarSizes = {
    sm: 'h-8 w-8',
    md: 'h-12 w-12',
    lg: 'h-16 w-16',
  }

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  const paddingClasses = {
    none: '',
    sm: 'p-2 sm:p-3',
    md: 'p-4 sm:p-6',
    lg: 'p-6 sm:p-8',
  }

  if (!host && !title) {
    return null
  }

  const avatarUrl = host?.avatar || host?.avatar_image?.url
  const hostName = host?.name || 'Host'
  const hostRole = host?.role

  const content = (
    <div
      className={cn(
        'bg-background flex-shrink-0',
        paddingClasses[padding],
        showBorder && 'border-b border-border',
        className
      )}
    >
      {host && (
        <div className={cn("flex items-center gap-3", title && "mb-3")}>
          {clickable && host.profileLink ? (
            <Link
              href={host.profileLink}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
              aria-label={`View ${hostName} profile`}
            >
              {avatarUrl ? (
                <Avatar className={cn(avatarSizes[avatarSize])}>
                  <AvatarImage src={avatarUrl} alt={hostName} />
                  <AvatarFallback>{getHostInitials(host.name)}</AvatarFallback>
                </Avatar>
              ) : (
                <div
                  className={cn(
                    'rounded-full bg-muted flex items-center justify-center',
                    avatarSizes[avatarSize]
                  )}
                >
                  <span
                    className={cn(
                      'font-semibold text-muted-foreground',
                      avatarSize === 'sm' && 'text-xs',
                      avatarSize === 'md' && 'text-lg',
                      avatarSize === 'lg' && 'text-xl'
                    )}
                  >
                    {getHostInitials(host.name)}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'font-medium text-foreground truncate hover:underline',
                    textSizes[avatarSize]
                  )}
                >
                  {hostName}
                </p>
                {showRole && hostRole && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {hostRole}
                  </p>
                )}
              </div>
            </Link>
          ) : (
            <>
              {avatarUrl ? (
                <Avatar className={cn(avatarSizes[avatarSize])}>
                  <AvatarImage src={avatarUrl} alt={hostName} />
                  <AvatarFallback>{getHostInitials(host.name)}</AvatarFallback>
                </Avatar>
              ) : (
                <div
                  className={cn(
                    'rounded-full bg-muted flex items-center justify-center',
                    avatarSizes[avatarSize]
                  )}
                >
                  <span
                    className={cn(
                      'font-semibold text-muted-foreground',
                      avatarSize === 'sm' && 'text-xs',
                      avatarSize === 'md' && 'text-lg',
                      avatarSize === 'lg' && 'text-xl'
                    )}
                  >
                    {getHostInitials(host.name)}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'font-medium text-foreground truncate',
                    textSizes[avatarSize]
                  )}
                >
                  {hostName}
                </p>
                {showRole && hostRole && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {hostRole}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
      {title && (
        <h3
          className={cn(
            'font-semibold text-foreground line-clamp-2',
            avatarSize === 'sm' && 'text-base sm:text-lg',
            avatarSize === 'md' && 'text-lg sm:text-xl',
            avatarSize === 'lg' && 'text-xl sm:text-2xl'
          )}
        >
          {title}
        </h3>
      )}
    </div>
  )

  return content
}

