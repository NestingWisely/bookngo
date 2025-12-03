'use client'

import * as React from 'react'
import Image from 'next/image'
import { UserInfoCard } from '@/components/UserInfoCard'
import { VerificationBadge, type VerificationType } from './VerificationBadge'
import { RatingDisplay } from '@/components/reviews/RatingDisplay'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { Calendar, MapPin, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type User, type Profile } from '@/types'

export interface UserProfileHeaderProps {
  user: User
  profile?: Profile | null
  averageRating?: number | null
  totalReviews?: number
  verificationBadges?: VerificationType[]
  joinedDate?: string
  responseTime?: string
  responseRate?: number
  location?: string
  className?: string
  showStats?: boolean
}

/**
 * UserProfileHeader - Reusable enterprise-grade header component for user profiles
 * Uses shadcn UI components for consistent theming
 * 
 * @example
 * ```tsx
 * <UserProfileHeader
 *   user={user}
 *   profile={profile}
 *   averageRating={4.5}
 *   totalReviews={120}
 *   verificationBadges={['identity', 'background-check', 'vetted']}
 *   joinedDate="2020-01-15"
 *   responseTime="2 hours"
 *   responseRate={98}
 * />
 * ```
 */
export function UserProfileHeader({
  user,
  profile,
  averageRating,
  totalReviews = 0,
  verificationBadges = [],
  joinedDate,
  responseTime,
  responseRate,
  location,
  className,
  showStats = true,
}: UserProfileHeaderProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return null
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
      })
    } catch {
      return null
    }
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Cover Image */}
      <div className="relative w-full aspect-[473/159] rounded-lg overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-muted border border-border">
        {profile?.cover_image?.url ? (
          <Image
            src={profile.cover_image.url}
            alt={`${user.first_name} ${user.last_name} cover`}
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <p className="text-sm opacity-50">No cover image</p>
            </div>
          </div>
        )}
      </div>

      {/* User Info Section */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex-1 space-y-4">
          <UserInfoCard
            user={{
              ...user,
              avatar_url: user.avatar_url || profile?.avatar_image?.url,
            }}
            avatarSize="lg"
            showRole={false}
            clickable={false}
            padding="none"
            showBorder={false}
          />

          {/* Bio */}
          {profile?.bio && (
            <p className="text-muted-foreground max-w-2xl leading-relaxed">
              {profile.bio}
            </p>
          )}

          {/* Location */}
          {location && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{location}</span>
            </div>
          )}

          {/* Rating */}
          {averageRating && totalReviews > 0 && (
            <div className="flex items-center gap-4">
              <RatingDisplay
                rating={averageRating}
                reviewCount={totalReviews}
                variant="inline"
                starSize={20}
                showValue={true}
              />
            </div>
          )}

          {/* Verification Badges */}
          {verificationBadges.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {verificationBadges.map((type) => (
                <VerificationBadge key={type} type={type} size="sm" />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats Section */}
      {showStats && (
        <>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {joinedDate && (
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Joined</p>
                  <p className="text-sm font-medium">
                    {formatDate(joinedDate) || 'N/A'}
                  </p>
                </div>
              </div>
            )}

            {responseTime && (
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">
                    Response Time
                  </p>
                  <p className="text-sm font-medium">{responseTime}</p>
                </div>
              </div>
            )}

            {responseRate !== undefined && (
              <div className="flex items-center gap-3">
                <div className="h-5 w-5 rounded-full bg-green-500 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">✓</span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Response Rate
                  </p>
                  <p className="text-sm font-medium">{responseRate}%</p>
                </div>
              </div>
            )}

            {totalReviews > 0 && (
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center">
                  <span className="text-xs">⭐</span>
                </Badge>
                <div>
                  <p className="text-xs text-muted-foreground">Total Reviews</p>
                  <p className="text-sm font-medium">{totalReviews}</p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

