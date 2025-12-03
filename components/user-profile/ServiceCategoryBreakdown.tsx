'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { type Service, type Category } from '@/types'

export interface CategoryStats {
  category: Category
  count: number
  averageRating?: number
}

export interface ServiceCategoryBreakdownProps {
  categories: CategoryStats[]
  totalServices: number
  className?: string
  showRatings?: boolean
}

/**
 * ServiceCategoryBreakdown - Reusable component for displaying service category breakdown
 * Uses shadcn UI Card and Badge components
 * 
 * @example
 * ```tsx
 * <ServiceCategoryBreakdown
 *   categories={[
 *     { category: photographyCategory, count: 15, averageRating: 4.8 },
 *     { category: cateringCategory, count: 10, averageRating: 4.5 },
 *   ]}
 *   totalServices={25}
 * />
 * ```
 */
export function ServiceCategoryBreakdown({
  categories,
  totalServices,
  className,
  showRatings = false,
}: ServiceCategoryBreakdownProps) {
  // Sort by count descending
  const sortedCategories = [...categories].sort((a, b) => b.count - a.count)

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Services by Category
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedCategories.map((item) => {
            const percentage = (item.count / totalServices) * 100

            return (
              <div key={item.category.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {item.category.image?.url && (
                      <img
                        src={item.category.image.url}
                        alt={item.category.name}
                        className="h-8 w-8 rounded object-cover"
                      />
                    )}
                    <span className="font-medium text-sm">
                      {item.category.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {item.count} {item.count === 1 ? 'service' : 'services'}
                    </Badge>
                    {showRatings && item.averageRating && (
                      <span className="text-xs text-muted-foreground">
                        ⭐ {item.averageRating.toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground">
                  {percentage.toFixed(1)}% of total services
                </span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

