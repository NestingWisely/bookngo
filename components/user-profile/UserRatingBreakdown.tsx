'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { StarRating } from '@/components/reviews/StarRating'
import { cn } from '@/lib/utils'

export interface RatingBreakdown {
  rating: number
  count: number
  percentage: number
}

export interface UserRatingBreakdownProps {
  averageRating: number
  totalReviews: number
  breakdown: RatingBreakdown[]
  className?: string
  showAverage?: boolean
}

/**
 * UserRatingBreakdown - Reusable component for displaying rating breakdown
 * Uses shadcn UI Card and Progress components
 * 
 * @example
 * ```tsx
 * <UserRatingBreakdown
 *   averageRating={4.5}
 *   totalReviews={120}
 *   breakdown={[
 *     { rating: 5, count: 60, percentage: 50 },
 *     { rating: 4, count: 40, percentage: 33.3 },
 *     { rating: 3, count: 15, percentage: 12.5 },
 *     { rating: 2, count: 3, percentage: 2.5 },
 *     { rating: 1, count: 2, percentage: 1.7 },
 *   ]}
 * />
 * ```
 */
export function UserRatingBreakdown({
  averageRating,
  totalReviews,
  breakdown,
  className,
  showAverage = true,
}: UserRatingBreakdownProps) {
  // Sort breakdown from highest to lowest rating
  const sortedBreakdown = [...breakdown].sort((a, b) => b.rating - a.rating)

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Rating Breakdown</CardTitle>
        {showAverage && (
          <div className="flex items-center gap-3 mt-2">
            <div className="flex items-center gap-1">
              <span className="text-2xl font-semibold">
                {averageRating.toFixed(1)}
              </span>
              <StarRating rating={averageRating} starSize={20} />
            </div>
            <span className="text-sm text-muted-foreground">
              ({totalReviews} {totalReviews === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sortedBreakdown.map((item) => (
            <div key={item.rating} className="flex items-center gap-3">
              <div className="flex items-center gap-1 min-w-[80px]">
                <span className="text-sm font-medium w-4">{item.rating}</span>
                <StarRating rating={1} starSize={12} />
              </div>
              <div className="flex-1">
                <Progress
                  value={item.percentage}
                  className="h-2"
                />
              </div>
              <div className="flex items-center gap-2 min-w-[80px] justify-end">
                <span className="text-sm text-muted-foreground">
                  {item.count}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({item.percentage.toFixed(1)}%)
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

