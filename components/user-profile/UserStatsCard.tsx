'use client'

import * as React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  MessageSquare,
  Star,
  Award,
  Clock,
  TrendingUp,
  CheckCircle2,
  Users,
  Calendar,
  MapPin,
  DollarSign,
  BarChart3,
  Activity,
} from 'lucide-react'

export type StatIconName =
  | 'message-square'
  | 'star'
  | 'award'
  | 'clock'
  | 'trending-up'
  | 'check-circle-2'
  | 'users'
  | 'calendar'
  | 'map-pin'
  | 'dollar-sign'
  | 'bar-chart-3'
  | 'activity'

const iconMap: Record<StatIconName, React.ComponentType<{ className?: string }>> = {
  'message-square': MessageSquare,
  star: Star,
  award: Award,
  clock: Clock,
  'trending-up': TrendingUp,
  'check-circle-2': CheckCircle2,
  users: Users,
  calendar: Calendar,
  'map-pin': MapPin,
  'dollar-sign': DollarSign,
  'bar-chart-3': BarChart3,
  activity: Activity,
}

export interface StatItem {
  label: string
  value: string | number
  icon?: StatIconName
  description?: string
  trend?: {
    value: number
    isPositive: boolean
  }
}

export interface UserStatsCardProps {
  title?: string
  stats: StatItem[]
  columns?: 2 | 3 | 4
  className?: string
  variant?: 'default' | 'compact' | 'detailed'
}

/**
 * UserStatsCard - Reusable component for displaying user statistics
 * Uses shadcn UI Card component for consistent theming
 * 
 * @example
 * ```tsx
 * <UserStatsCard
 *   title="Performance Metrics"
 *   stats={[
 *     { label: 'Response Rate', value: '98%', icon: MessageSquare },
 *     { label: 'Avg Response Time', value: '2h', icon: Clock },
 *   ]}
 *   columns={2}
 * />
 * ```
 */
export function UserStatsCard({
  title,
  stats,
  columns = 3,
  className,
  variant = 'default',
}: UserStatsCardProps) {
  const gridCols = {
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  }

  const paddingClasses = {
    default: 'p-6',
    compact: 'p-4',
    detailed: 'p-8',
  }

  return (
    <Card className={cn(className)}>
      {title && (
        <CardHeader className={cn(paddingClasses[variant], 'pb-4')}>
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className={cn(paddingClasses[variant], title && 'pt-0')}>
        <div className={cn('grid gap-4', gridCols[columns])}>
          {stats.map((stat, index) => {
            const IconComponent = stat.icon ? iconMap[stat.icon] : undefined
            return (
              <div
                key={index}
                className={cn(
                  'flex flex-col',
                  variant === 'compact' ? 'gap-1' : 'gap-2'
                )}
              >
                <div className="flex items-center gap-2">
                  {IconComponent && (
                    <IconComponent
                      className={cn(
                        'text-muted-foreground',
                        variant === 'compact' ? 'h-4 w-4' : 'h-5 w-5'
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      'text-muted-foreground',
                      variant === 'compact' ? 'text-xs' : 'text-sm'
                    )}
                  >
                    {stat.label}
                  </span>
                </div>
              <div className="flex items-baseline gap-2">
                <span
                  className={cn(
                    'font-semibold text-foreground',
                    variant === 'compact' ? 'text-lg' : 'text-2xl'
                  )}
                >
                  {stat.value}
                </span>
                {stat.trend && (
                  <span
                    className={cn(
                      'text-xs font-medium',
                      stat.trend.isPositive
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-red-600 dark:text-red-400'
                    )}
                  >
                    {stat.trend.isPositive ? '+' : ''}
                    {stat.trend.value}%
                  </span>
                )}
              </div>
                {stat.description && variant === 'detailed' && (
                  <p className="text-xs text-muted-foreground">
                    {stat.description}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

