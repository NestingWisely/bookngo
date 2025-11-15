'use client'

import { useState } from 'react'
import { type Review } from '@/types'
import { Button } from '@/components/ui/button'
import { StarRating } from './StarRating'
import { HostReply } from './HostReply'
import { ReviewerInfo } from '@/components/ReviewerInfo'
import { cn } from '@/lib/utils'

export interface ReviewItemProps {
  /**
   * The review data to display
   */
  review: Review
  /**
   * Whether the current user is the service provider (can reply)
   */
  isServiceProvider?: boolean
  /**
   * Callback when host reply is submitted
   */
  onHostReply?: (reviewId: string, reply: string) => Promise<void>
  /**
   * Maximum length before truncating review text
   */
  maxTextLength?: number
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Whether to show the full review text by default
   */
  showFullText?: boolean
  /**
   * Service provider name
   */
  providerName?: string
  /**
   * Service provider avatar URL
   */
  providerAvatarUrl?: string
  /**
   * Service provider profile link
   */
  providerProfileLink?: string
}

/**
 * ReviewItem - A reusable component for displaying individual reviews
 * 
 * @example
 * ```tsx
 * <ReviewItem
 *   review={review}
 *   isServiceProvider={true}
 *   onHostReply={async (id, reply) => {
 *     await submitHostReply(id, reply)
 *   }}
 * />
 * ```
 */
export function ReviewItem({
  review,
  isServiceProvider = false,
  onHostReply,
  maxTextLength = 200,
  className,
  showFullText = false,
  providerName,
  providerAvatarUrl,
  providerProfileLink,
}: ReviewItemProps) {
  const [isExpanded, setIsExpanded] = useState(showFullText)
  const isLongReview = review.text.length > maxTextLength
  const displayText = isExpanded || !isLongReview ? review.text : `${review.text.slice(0, maxTextLength)}...`

  return (
    <div className={cn('space-y-4 pb-6 border-b border-border last:border-b-0', className)}>
      {/* Reviewer Info */}
      <div className="flex items-start justify-between gap-4">
        <ReviewerInfo
          name={review.author}
          avatarUrl={review.authorAvatar || review.author_avatar_image?.url || null}
          location={review.authorLocation || null}
          profileLink={
            review.user_id
              ? `/users/profile/${review.user_id}`
              : undefined
          }
          avatarSize="md"
          clickable={true}
        />
      </div>

      {/* Rating and Date */}
      <div className="flex items-center gap-2 flex-wrap">
        <StarRating rating={review.rating} starSize={16} />
        <span className="text-sm text-muted-foreground">·</span>
        <span className="text-sm text-muted-foreground">
          {review.date || new Date(review.created_at || '').toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </span>
      </div>

      {/* Review Text */}
      <div className="text-sm text-foreground leading-relaxed">
        <p className="whitespace-pre-wrap">{displayText}</p>
        {isLongReview && (
          <Button
            variant="ghost"
            size="sm"
            className="h-auto p-0 mt-2 text-sm font-normal text-primary hover:text-primary/80"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Show less' : 'Show more'}
          </Button>
        )}
      </div>

      {/* Host Reply */}
      {review.host_reply ? (
        <HostReply
          reply={review.host_reply}
          replyDate={review.host_reply_date || review.updated_at}
          isEditable={isServiceProvider}
          onUpdate={onHostReply ? (reply) => onHostReply(review.id, reply) : undefined}
          providerName={providerName}
          providerAvatarUrl={providerAvatarUrl}
          providerProfileLink={providerProfileLink}
        />
      ) : isServiceProvider && onHostReply ? (
        <HostReply
          isEditable={true}
          onUpdate={async (reply) => {
            await onHostReply(review.id, reply)
          }}
          providerName={providerName}
          providerAvatarUrl={providerAvatarUrl}
          providerProfileLink={providerProfileLink}
        />
      ) : null}
    </div>
  )
}

