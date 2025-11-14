'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { StarRatingInput } from './StarRatingInput'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

const reviewFormSchema = z.object({
  rating: z.number().int().min(1, 'Rating is required').max(5, 'Rating must be between 1 and 5'),
  text: z.string().min(10, 'Review must be at least 10 characters').max(2000, 'Review must be less than 2000 characters'),
  author: z.string().min(1, 'Name is required').max(255, 'Name must be less than 255 characters'),
  authorLocation: z.string().max(255, 'Location must be less than 255 characters').optional(),
})

export type ReviewFormData = z.infer<typeof reviewFormSchema>

export interface ReviewFormProps {
  /**
   * Service ID for the review
   */
  serviceId: string
  /**
   * User ID (optional, if user is authenticated)
   */
  userId?: string
  /**
   * Default author name (if user is authenticated)
   */
  defaultAuthor?: string
  /**
   * Default author location (if user is authenticated)
   */
  defaultAuthorLocation?: string
  /**
   * Callback when review is successfully submitted
   */
  onSubmitSuccess?: (review: any) => void
  /**
   * Callback when form submission fails
   */
  onSubmitError?: (error: Error) => void
  /**
   * Additional CSS classes
   */
  className?: string
  /**
   * Whether to show the form in a compact layout
   */
  compact?: boolean
}

/**
 * ReviewForm - A reusable component for submitting reviews
 * 
 * @example
 * ```tsx
 * <ReviewForm
 *   serviceId="service-123"
 *   userId="user-456"
 *   defaultAuthor="John Doe"
 *   onSubmitSuccess={(review) => console.log('Review submitted:', review)}
 * />
 * ```
 */
export function ReviewForm({
  serviceId,
  userId,
  defaultAuthor,
  defaultAuthorLocation,
  onSubmitSuccess,
  onSubmitError,
  className,
  compact = false,
}: ReviewFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<ReviewFormData>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      rating: 0,
      text: '',
      author: defaultAuthor || '',
      authorLocation: defaultAuthorLocation || '',
    },
  })

  const rating = watch('rating')

  const onSubmit = async (data: ReviewFormData) => {
    setIsSubmitting(true)
    try {
      const reviewData = {
        service_id: serviceId,
        rating: data.rating,
        text: data.text,
        author: data.author,
        authorLocation: data.authorLocation || undefined,
        user_id: userId || undefined,
        date: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
      }

      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reviewData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to submit review')
      }

      const review = await response.json()
      reset()
      onSubmitSuccess?.(review)
    } catch (error) {
      const err = error instanceof Error ? error : new Error('An unknown error occurred')
      onSubmitError?.(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn('space-y-6', className)}
      noValidate
    >
      <div className="space-y-4">
        {/* Rating Input */}
        <StarRatingInput
          value={rating}
          onChange={(value) => setValue('rating', value, { shouldValidate: true })}
          label="Your Rating"
          required
          error={errors.rating?.message}
        />

        {/* Review Text */}
        <div className="space-y-2">
          <Label htmlFor="review-text">
            Your Review
            <span className="text-destructive ml-1">*</span>
          </Label>
          <Textarea
            id="review-text"
            {...register('text')}
            rows={compact ? 4 : 6}
            className={cn(
              errors.text && 'border-destructive'
            )}
            placeholder="Share your experience with this service..."
            disabled={isSubmitting}
          />
          {errors.text && (
            <p className="text-sm text-destructive" role="alert">
              {errors.text.message}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Minimum 10 characters, maximum 2000 characters
          </p>
        </div>

        {/* Author Name */}
        <div className="space-y-2">
          <Label htmlFor="review-author">
            Your Name
            <span className="text-destructive ml-1">*</span>
          </Label>
          <Input
            id="review-author"
            {...register('author')}
            placeholder="Enter your name"
            disabled={isSubmitting || !!defaultAuthor}
            className={errors.author ? 'border-destructive' : ''}
          />
          {errors.author && (
            <p className="text-sm text-destructive" role="alert">
              {errors.author.message}
            </p>
          )}
        </div>

        {/* Author Location (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="review-location">
            Your Location <span className="text-muted-foreground font-normal">(Optional)</span>
          </Label>
          <Input
            id="review-location"
            {...register('authorLocation')}
            placeholder="e.g., New York, NY"
            disabled={isSubmitting}
            className={errors.authorLocation ? 'border-destructive' : ''}
          />
          {errors.authorLocation && (
            <p className="text-sm text-destructive" role="alert">
              {errors.authorLocation.message}
            </p>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        disabled={isSubmitting || rating === 0}
        className="w-full sm:w-auto"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        ) : (
          'Submit Review'
        )}
      </Button>
    </form>
  )
}

