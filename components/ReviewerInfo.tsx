'use client'

import Link from 'next/link'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export interface ReviewerInfoProps {
  /**
   * Reviewer's name
   */
  name?: string | null
  /**
   * Reviewer's avatar image URL
   */
  avatarUrl?: string | null
  /**
   * Reviewer's location (optional)
   */
  location?: string | null
  /**
   * Link to reviewer's profile (optional)
   */
  profileLink?: string
  /**
   * Avatar size - defaults to 'md' (40px)
   */
  avatarSize?: 'sm' | 'md' | 'lg'
  /**
   * Whether to make the name clickable (links to profile if profileLink exists)
   * @default true
   */
  clickable?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ReviewerInfo - Reusable component for displaying reviewer information
 * Uses shadcn UI components for theming consistency
 * 
 * @example
 * ```tsx
 * <ReviewerInfo
 *   name="John Doe"
 *   avatarUrl="https://example.com/avatar.jpg"
 *   location="New York, NY"
 *   profileLink="/users/john-doe"
 * />
 * ```
 */
export function ReviewerInfo({
  name = 'Anonymous',
  avatarUrl,
  location,
  profileLink,
  avatarSize = 'md',
  clickable = true,
  className,
}: ReviewerInfoProps) {
  const getInitials = (name: string | null | undefined) => {
    if (!name || typeof name !== 'string') {
      return '??'
    }
    return name
      .split(' ')
      .map((n) => n[0])
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) || '??'
  }

  const avatarSizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  }

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  }

  const content = (
    <div className={cn('flex items-center gap-3 flex-1', className)}>
      {clickable && profileLink ? (
        <Link
          href={profileLink}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
          aria-label={`View ${name || 'Anonymous'} profile`}
        >
          {avatarUrl ? (
            <Avatar className={cn(avatarSizes[avatarSize])}>
              <AvatarImage src={avatarUrl} alt={name || 'Anonymous'} />
              <AvatarFallback>{getInitials(name)}</AvatarFallback>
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
                  avatarSize === 'md' && 'text-sm',
                  avatarSize === 'lg' && 'text-base'
                )}
              >
                {getInitials(name)}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p
              className={cn(
                'font-semibold text-foreground truncate hover:underline',
                textSizes[avatarSize]
              )}
            >
              {name || 'Anonymous'}
            </p>
            {location && (
              <p
                className={cn(
                  'text-muted-foreground truncate',
                  avatarSize === 'sm' && 'text-[10px]',
                  avatarSize === 'md' && 'text-xs',
                  avatarSize === 'lg' && 'text-sm'
                )}
              >
                {location}
              </p>
            )}
          </div>
        </Link>
      ) : (
        <>
          {avatarUrl ? (
            <Avatar className={cn(avatarSizes[avatarSize])}>
              <AvatarImage src={avatarUrl} alt={name || 'Anonymous'} />
              <AvatarFallback>{getInitials(name)}</AvatarFallback>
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
                  avatarSize === 'md' && 'text-sm',
                  avatarSize === 'lg' && 'text-base'
                )}
              >
                {getInitials(name)}
              </span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p
              className={cn(
                'font-semibold text-foreground truncate',
                textSizes[avatarSize]
              )}
            >
              {name || 'Anonymous'}
            </p>
            {location && (
              <p
                className={cn(
                  'text-muted-foreground truncate',
                  avatarSize === 'sm' && 'text-[10px]',
                  avatarSize === 'md' && 'text-xs',
                  avatarSize === 'lg' && 'text-sm'
                )}
              >
                {location}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  )

  return content
}

