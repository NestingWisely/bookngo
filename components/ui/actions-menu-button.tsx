'use client'

import * as React from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ActionMenuItem {
  /**
   * Unique identifier for the action
   */
  id: string
  /**
   * Display label for the action
   */
  label: string
  /**
   * Optional icon component (React element)
   */
  icon?: React.ReactNode
  /**
   * Optional href for navigation (if provided, will use Link)
   */
  href?: string
  /**
   * Optional click handler (used if href is not provided)
   */
  onClick?: () => void
  /**
   * Whether this action is destructive (e.g., delete)
   * @default false
   */
  destructive?: boolean
  /**
   * Whether to show a separator before this item
   * @default false
   */
  showSeparator?: boolean
  /**
   * Whether this item is disabled
   * @default false
   */
  disabled?: boolean
}

export interface ActionsMenuButtonProps {
  /**
   * Array of action items to display in the menu
   */
  actions: ActionMenuItem[]
  /**
   * Optional label for the actions menu
   * @default "Actions"
   */
  menuLabel?: string
  /**
   * Button variant
   * @default "secondary"
   */
  variant?: 'default' | 'secondary' | 'ghost' | 'outline' | 'destructive' | 'link'
  /**
   * Button size
   * @default "icon"
   */
  size?: 'default' | 'sm' | 'lg' | 'icon'
  /**
   * Custom className for the button
   */
  buttonClassName?: string
  /**
   * Custom className for the menu content
   */
  menuClassName?: string
  /**
   * Alignment of the dropdown menu
   * @default "end"
   */
  align?: 'start' | 'end' | 'center'
  /**
   * Whether to show the button only on hover (requires parent with 'group' class)
   * @default false
   */
  showOnHover?: boolean
  /**
   * Optional click handler for the trigger button
   */
  onTriggerClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
  /**
   * Whether to stop propagation on button click
   * @default true
   */
  stopPropagation?: boolean
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ActionsMenuButton - Fully reusable actions menu button component
 * 
 * Displays a button with three vertical dots that opens a dropdown menu with customizable actions.
 * Supports both href-based navigation and onClick handlers.
 * 
 * @example
 * ```tsx
 * <ActionsMenuButton
 *   actions={[
 *     {
 *       id: 'view',
 *       label: 'View',
 *       icon: <Eye className="h-4 w-4" />,
 *       href: `/services/${service.id}`
 *     },
 *     {
 *       id: 'edit',
 *       label: 'Edit',
 *       icon: <Pencil className="h-4 w-4" />,
 *       href: `/dashboard/listings/${service.id}/edit`
 *     },
 *     {
 *       id: 'delete',
 *       label: 'Delete',
 *       icon: <Trash2 className="h-4 w-4" />,
 *       onClick: () => handleDelete(service),
 *       destructive: true,
 *       showSeparator: true
 *     }
 *   ]}
 *   showOnHover={true}
 * />
 * ```
 */
export function ActionsMenuButton({
  actions,
  menuLabel = 'Actions',
  variant = 'secondary',
  size = 'icon',
  buttonClassName,
  menuClassName,
  align = 'end',
  showOnHover = false,
  onTriggerClick,
  stopPropagation = true,
  className,
}: ActionsMenuButtonProps) {
  const handleTriggerClick = React.useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (stopPropagation) {
        e.preventDefault()
        e.stopPropagation()
      }
      onTriggerClick?.(e)
    },
    [stopPropagation, onTriggerClick]
  )

  const handleMenuClick = React.useCallback(
    (e: React.MouseEvent) => {
      if (stopPropagation) {
        e.stopPropagation()
      }
    },
    [stopPropagation]
  )

  if (actions.length === 0) {
    return null
  }

  return (
    <div className={cn(showOnHover && 'opacity-0 group-hover:opacity-100 transition-opacity', className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant={variant}
            size={size}
            className={cn(
              'h-8 w-8 bg-background/90 hover:bg-background shadow-sm border border-border',
              buttonClassName
            )}
            onClick={handleTriggerClick}
          >
            <span className="sr-only">Open menu</span>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={align} className={menuClassName} onClick={handleMenuClick}>
          {menuLabel && <DropdownMenuLabel>{menuLabel}</DropdownMenuLabel>}
          {actions.map((action, index) => {
            const showSeparator = action.showSeparator || (index > 0 && action.destructive)
            const itemContent = (
              <>
                {action.icon && <span className="mr-2">{action.icon}</span>}
                {action.label}
              </>
            )

            return (
              <React.Fragment key={action.id}>
                {showSeparator && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  asChild={!!action.href}
                  onClick={action.href ? undefined : action.onClick}
                  disabled={action.disabled}
                  className={cn(
                    action.destructive && 'text-destructive focus:text-destructive'
                  )}
                >
                  {action.href ? (
                    <Link href={action.href} className="flex items-center">
                      {itemContent}
                    </Link>
                  ) : (
                    itemContent
                  )}
                </DropdownMenuItem>
              </React.Fragment>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

