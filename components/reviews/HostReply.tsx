'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { Loader2, MessageSquare } from 'lucide-react'

export interface HostReplyProps {
  /**
   * The host reply text (if already exists)
   */
  reply?: string
  /**
   * The date of the reply
   */
  replyDate?: string
  /**
   * Whether the reply is editable
   */
  isEditable?: boolean
  /**
   * Callback when reply is submitted/updated
   */
  onUpdate?: (reply: string) => Promise<void>
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Label for the reply input
   */
  label?: string
  /**
   * Placeholder text for the reply input
   */
  placeholder?: string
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
 * HostReply - A reusable component for displaying and editing host replies to reviews
 * 
 * @example
 * ```tsx
 * <HostReply
 *   reply="Thank you for your feedback!"
 *   replyDate="2024-01-15"
 *   isEditable={true}
 *   onUpdate={async (reply) => {
 *     await updateHostReply(reviewId, reply)
 *   }}
 * />
 * ```
 */
export function HostReply({
  reply,
  replyDate,
  isEditable = false,
  onUpdate,
  className,
  label = 'Reply as service provider',
  placeholder = 'Write a reply to this review...',
  providerName,
  providerAvatarUrl,
  providerProfileLink,
}: HostReplyProps) {
  const [isEditing, setIsEditing] = useState(!reply && isEditable)
  const [replyText, setReplyText] = useState(reply || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!replyText.trim()) {
      setError('Reply cannot be empty')
      return
    }

    if (replyText.length > 2000) {
      setError('Reply must be less than 2000 characters')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      if (onUpdate) {
        await onUpdate(replyText.trim())
      } else {
        // If no onUpdate callback, we can't submit
        setError('Reply submission handler not provided')
        return
      }
      setIsEditing(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit reply')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    setReplyText(reply || '')
    setIsEditing(false)
    setError(null)
  }

  if (!isEditable && !reply) {
    return null
  }

  return (
    <div className={cn('space-y-3 pt-4 border-t border-border', className)}>
      {isEditing ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <Label htmlFor="host-reply">
              {label}
            </Label>
          </div>
          <div className="space-y-2">
            <Textarea
              id="host-reply"
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value)
                setError(null)
              }}
              rows={4}
              className={cn(
                error && 'border-destructive'
              )}
              placeholder={placeholder}
              disabled={isSubmitting}
            />
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {replyText.length} / 2000 characters
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || !replyText.trim()}
              size="sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : reply ? (
                'Update Reply'
              ) : (
                'Submit Reply'
              )}
            </Button>
            {reply && (
              <Button
                type="button"
                variant="ghost"
                onClick={handleCancel}
                disabled={isSubmitting}
                size="sm"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">
              Service Provider Response
            </span>
            {replyDate && (
              <>
                <span className="text-sm text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">
                  {new Date(replyDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </>
            )}
          </div>
          {/* Provider Info */}
          {providerName && (
            <div className="flex items-center gap-2 pl-6">
              {providerProfileLink ? (
                <Link
                  href={providerProfileLink}
                  className="flex items-center gap-2 hover:opacity-80 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-lg"
                  aria-label={`View ${providerName} profile`}
                >
                  {providerAvatarUrl ? (
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={providerAvatarUrl} alt={providerName} />
                      <AvatarFallback className="text-xs">
                        {providerName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {providerName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium text-foreground hover:underline">
                    {providerName}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-2">
                  {providerAvatarUrl ? (
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={providerAvatarUrl} alt={providerName} />
                      <AvatarFallback className="text-xs">
                        {providerName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {providerName
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2)}
                      </span>
                    </div>
                  )}
                  <span className="text-sm font-medium text-foreground">
                    {providerName}
                  </span>
                </div>
              )}
            </div>
          )}
          <div className="pl-6">
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {reply}
            </p>
            {isEditable && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(true)}
                className="mt-2 h-auto p-0 text-sm font-normal text-primary hover:text-primary/80"
              >
                {reply ? 'Edit reply' : 'Add reply'}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

