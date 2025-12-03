'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type NavigationItem } from '@/types'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface NavigationTabsProps {
  items: NavigationItem[]
  className?: string
}

export function NavigationTabs({ items, className }: NavigationTabsProps) {
  const pathname = usePathname()

  return (
    <div className={cn('flex border-r border-border', className)}>
      {items.map((item, index) => {
        // Use explicit active prop if provided, otherwise use pathname
        const isActive = item.active !== undefined 
          ? item.active 
          : pathname === item.href
        const isFirst = index === 0
        const isLast = index === items.length - 1

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'px-6 py-3 text-sm font-medium transition-colors hover:bg-accent flex items-center h-full relative',
              isActive ? 'text-foreground bg-accent' : 'text-muted-foreground',
              isFirst && 'rounded-l-full',
              isLast && 'rounded-r-full border-r-0'
            )}
          >
            {item.icon && <span className="mr-2">{item.icon}</span>}
            {item.label}
            {item.badge && (
              <Badge className="ml-1.5 px-1.5 py-0 text-[10px] leading-none bg-primary text-primary-foreground rounded-full">
                {item.badge}
              </Badge>
            )}
          </Link>
        )
      })}
    </div>
  )
}

