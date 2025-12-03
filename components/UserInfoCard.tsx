'use client'

import Link from 'next/link'
import { type User } from '@/types'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export interface UserInfoCardProps {
  /**
   * User/service provider information (replaces host)
   */
  user?: User
  /**
   * Optional title to display below the user info (e.g., service title)
   */
  title?: string
  /**
   * Optional category name to display under the user name
   */
  category?: string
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
 *   user={user}
 *   title="Service Title"
 *   avatarSize="md"
 *   showRole={true}
 * />
 * ```
 */
export function UserInfoCard({
  user,
  title,
  category,
  avatarSize = 'md',
  showRole = true,
  clickable = true,
  className,
  padding = 'md',
  showBorder = false,
}: UserInfoCardProps) {
  const getUserInitials = (firstName?: string, lastName?: string) => {
    if (!firstName && !lastName) return 'U'
    const first = firstName?.[0] || ''
    const last = lastName?.[0] || ''
    return (first + last).toUpperCase().slice(0, 2)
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

  if (!user && !title) {
    return null
  }

  const avatarUrl = user?.avatar_url
  const userName = user ? `${user.first_name} ${user.last_name}`.trim() : 'User'
  const userRole = user?.role

  const content = (
    <div
      className={cn(
        'bg-background flex-shrink-0',
        paddingClasses[padding],
        showBorder && 'border-b border-border',
        className
      )}
    >
      {user && (
        <div className={cn("flex items-center gap-3", title && "mb-3")}>
          {clickable && user.id ? (
            <Link
              href={`/users/${user.id}`}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
              aria-label={`View ${userName} profile`}
            >
              {avatarUrl ? (
                <Avatar className={cn(avatarSizes[avatarSize])}>
                  <AvatarImage src={avatarUrl} alt={userName} />
                  <AvatarFallback>{getUserInitials(user.first_name, user.last_name)}</AvatarFallback>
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
                    {getUserInitials(user.first_name, user.last_name)}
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
                  {userName}
                </p>
                {category && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {category}
                  </p>
                )}
                {showRole && userRole && !category && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {userRole}
                  </p>
                )}
              </div>
            </Link>
          ) : (
            <>
              {avatarUrl ? (
                <Avatar className={cn(avatarSizes[avatarSize])}>
                  <AvatarImage src={avatarUrl} alt={userName} />
                  <AvatarFallback>{getUserInitials(user.first_name, user.last_name)}</AvatarFallback>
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
                    {getUserInitials(user.first_name, user.last_name)}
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
                  {userName}
                </p>
                {category && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {category}
                  </p>
                )}
                {showRole && userRole && !category && (
                  <p
                    className={cn(
                      'text-muted-foreground truncate',
                      avatarSize === 'sm' && 'text-[10px]',
                      avatarSize === 'md' && 'text-xs',
                      avatarSize === 'lg' && 'text-sm'
                    )}
                  >
                    {userRole}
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

