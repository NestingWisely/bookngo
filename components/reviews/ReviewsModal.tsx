'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { type Review, type Service } from '@/types'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ReviewList } from './ReviewList'
import { RatingDisplay } from './RatingDisplay'
import { cn } from '@/lib/utils'

export interface ReviewsModalProps {
  /**
   * Whether the modal is open
   */
  open: boolean
  /**
   * Callback when modal should close
   */
  onOpenChange: (open: boolean) => void
  /**
   * Array of all reviews
   */
  reviews: Review[]
  /**
   * Optional service data for displaying rating and review count in header
   */
  service?: Service
  /**
   * Optional rating value (used if service is not provided)
   */
  rating?: number
  /**
   * Optional review count (used if service is not provided)
   */
  reviewCount?: number
  /**
   * Modal title (default: "Reviews")
   */
  title?: string
  /**
   * Empty state message (default: "No reviews yet. Be the first to review this service!")
   */
  emptyMessage?: string
  /**
   * Whether the current user is the service provider (can reply to reviews)
   */
  isServiceProvider?: boolean
  /**
   * Callback when host reply is submitted
   */
  onHostReply?: (reviewId: string, reply: string) => Promise<void>
  /**
   * Number of reviews to load per batch (default: 10)
   */
  batchSize?: number
  /**
   * Maximum width of the modal (default: "max-w-4xl")
   */
  maxWidth?: string
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ReviewsModal - A fully reusable modal component for displaying reviews with infinite scrolling
 * 
 * Shows first batch of reviews (default 10) and loads more as user scrolls.
 * Can be used anywhere in the application with flexible configuration options.
 * 
 * @example
 * ```tsx
 * // Basic usage with service object
 * <ReviewsModal
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   service={service}
 *   reviews={allReviews}
 * />
 * ```
 * 
 * @example
 * ```tsx
 * // Usage without service object (just reviews)
 * <ReviewsModal
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   reviews={reviews}
 *   rating={4.5}
 *   reviewCount={42}
 *   title="Customer Reviews"
 * />
 * ```
 * 
 * @example
 * ```tsx
 * // Custom configuration
 * <ReviewsModal
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   reviews={reviews}
 *   batchSize={20}
 *   maxWidth="max-w-6xl"
 *   emptyMessage="No reviews available"
 * />
 * ```
 */
export function ReviewsModal({
  open,
  onOpenChange,
  reviews,
  service,
  rating,
  reviewCount,
  title = 'Reviews',
  emptyMessage = "No reviews yet. Be the first to review this service!",
  isServiceProvider = false,
  onHostReply,
  batchSize = 10,
  maxWidth = 'max-w-4xl',
  className,
}: ReviewsModalProps) {
  const [displayedReviews, setDisplayedReviews] = useState<Review[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const observerTargetRef = useRef<HTMLDivElement>(null)
  const displayedReviewsRef = useRef<Review[]>([])
  
  // Keep ref in sync with state
  useEffect(() => {
    displayedReviewsRef.current = displayedReviews
  }, [displayedReviews])

  // Reset displayed reviews when modal opens
  useEffect(() => {
    if (open) {
      const initialReviews = reviews.slice(0, batchSize)
      setDisplayedReviews(initialReviews)
    } else {
      // Reset when modal closes
      setDisplayedReviews([])
    }
  }, [open, reviews, batchSize])

  // Load more reviews function
  const loadMoreReviews = useCallback(() => {
    setDisplayedReviews((prev) => {
      if (prev.length >= reviews.length) {
        return prev
      }
      const nextBatch = reviews.slice(0, prev.length + batchSize)
      return nextBatch
    })
  }, [reviews, batchSize])

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (!open) return

    let observer: IntersectionObserver | null = null
    let scrollContainer: HTMLDivElement | null = null
    let scrollHandler: (() => void) | null = null
    let isLoadingRef = false

    const handleLoadMore = () => {
      if (isLoadingRef) {
        console.log('handleLoadMore: Already loading, skipping')
        return
      }
      
      const currentLength = displayedReviewsRef.current.length
      console.log('handleLoadMore: currentLength=', currentLength, 'reviews.length=', reviews.length)
      
      if (currentLength >= reviews.length) {
        console.log('handleLoadMore: All reviews already loaded')
        return
      }

      // Set loading state synchronously to prevent multiple calls
      isLoadingRef = true
      setIsLoading(true)

      // Calculate next batch size
      const nextBatchSize = Math.min(batchSize, reviews.length - currentLength)
      console.log('handleLoadMore: Loading next batch of', nextBatchSize, 'reviews')

      setTimeout(() => {
        setDisplayedReviews((prev) => {
          const newLength = prev.length + nextBatchSize
          if (newLength >= reviews.length) {
            console.log('handleLoadMore: Loaded all reviews, total:', reviews.length)
            isLoadingRef = false
            setIsLoading(false)
            return reviews // Return all reviews
          }
          const nextBatch = reviews.slice(0, newLength)
          console.log('handleLoadMore: Loaded batch, new total:', nextBatch.length)
          isLoadingRef = false
          setIsLoading(false)
          return nextBatch
        })
      }, 200)
    }

    // Wait for DOM to be ready
    const timeoutId = setTimeout(() => {
      if (!observerTargetRef.current || !scrollContainerRef.current) return

      scrollContainer = scrollContainerRef.current

      // Create observer with scroll container as root
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          if (entry.isIntersecting && !isLoadingRef) {
            handleLoadMore()
          }
        },
        {
          root: scrollContainer,
          rootMargin: '100px',
          threshold: 0.1,
        }
      )

      const target = observerTargetRef.current
      if (target && observer) {
        observer.observe(target)
      }

      // Also add scroll event listener as fallback with throttling
      let scrollTimeout: NodeJS.Timeout | null = null
      let lastScrollTop = scrollContainer.scrollTop
      
      scrollHandler = () => {
        if (scrollTimeout || isLoadingRef || !scrollContainer) return
        
        const currentScrollTop = scrollContainer.scrollTop
        // Only trigger if scrolling down
        if (currentScrollTop <= lastScrollTop) {
          lastScrollTop = currentScrollTop
          return
        }
        lastScrollTop = currentScrollTop
        
        scrollTimeout = setTimeout(() => {
          if (!scrollContainer || !observerTargetRef.current || isLoadingRef) {
            scrollTimeout = null
            return
          }
          
          const target = observerTargetRef.current
          const containerRect = scrollContainer.getBoundingClientRect()
          const targetRect = target.getBoundingClientRect()
          
          // Check if target is near the bottom of the container
          if (targetRect.top <= containerRect.bottom + 100) {
            handleLoadMore()
          }
          
          scrollTimeout = null
        }, 150)
      }

      scrollContainer.addEventListener('scroll', scrollHandler, { passive: true })
    }, 200)

    return () => {
      clearTimeout(timeoutId)
      if (observer) {
        observer.disconnect()
      }
      if (scrollContainer && scrollHandler) {
        scrollContainer.removeEventListener('scroll', scrollHandler)
      }
    }
  }, [open, reviews.length, batchSize, displayedReviews.length])

  const hasMore = displayedReviews.length < reviews.length

  // Get rating and review count from service or props
  const displayRating = service?.rating ?? rating
  const displayReviewCount = service?.reviewCount ?? reviewCount

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(maxWidth, 'max-h-[90vh] flex flex-col p-0', className)}>
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border flex-shrink-0">
          <DialogTitle className="text-2xl font-semibold">
            {title}
          </DialogTitle>
          {displayRating && displayReviewCount && (
            <div className="pt-2">
              <RatingDisplay
                rating={displayRating}
                reviewCount={displayReviewCount}
                starSize={20}
                headingSize="sm"
                variant="inline"
              />
            </div>
          )}
        </DialogHeader>

        {/* Scrollable content area */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-6 py-4 min-h-0"
          style={{ maxHeight: 'calc(90vh - 200px)' }}
        >
          {displayedReviews.length > 0 ? (
            <div className="space-y-6">
              <ReviewList
                reviews={displayedReviews}
                isServiceProvider={isServiceProvider}
                onHostReply={onHostReply}
                showAll={true}
                maxTextLength={200}
              />

              {/* Loading indicator and observer target */}
              {hasMore && (
                <div
                  ref={observerTargetRef}
                  className="flex flex-col items-center justify-center py-8"
                >
                  {isLoading && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <span>Loading more reviews...</span>
                    </div>
                  )}
                  {!isLoading && (
                    <div className="text-sm text-muted-foreground">
                      Scroll to load more reviews
                    </div>
                  )}
                </div>
              )}

              {!hasMore && displayedReviews.length > 0 && (
                <div className="text-center py-4 text-sm text-muted-foreground">
                  You've reached the end of the reviews
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                {emptyMessage}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

