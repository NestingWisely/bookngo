'use client'

import * as React from 'react'
import Link from 'next/link'
import { ServiceCard } from '@/components/ServiceCard'
import { type Service, type CardConfig } from '@/types'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Eye, Pencil, Trash2, MoreHorizontal } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ServiceCardWithActionsProps {
  /**
   * Service data to display
   */
  service: Service
  /**
   * Card configuration (width, height, borderRadius)
   */
  cardConfig?: CardConfig
  /**
   * Handler for view action
   */
  onView?: (service: Service) => void
  /**
   * Handler for edit action
   */
  onEdit?: (service: Service) => void
  /**
   * Handler for delete action
   */
  onDelete?: (service: Service) => void
  /**
   * Whether to show actions menu
   * @default true
   */
  showActions?: boolean
  /**
   * View link URL (if provided, will navigate to this URL)
   */
  viewHref?: string
  /**
   * Edit link URL (if provided, will navigate to this URL)
   */
  editHref?: string
  /**
   * Service detail page link
   */
  serviceHref?: string
  /**
   * Whether to show wishlist button
   * @default false (for dashboard context)
   */
  showWishlist?: boolean
  /**
   * Whether to show rating
   * @default true
   */
  showRating?: boolean
  /**
   * Handler for wishlist click
   */
  onWishlistClick?: (service: Service) => void
  /**
   * Handler for service card click
   */
  onServiceClick?: (service: Service) => void
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * ServiceCardWithActions - Reusable service card component with actions menu
 * 
 * Wraps ServiceCard and adds a dropdown menu with View, Edit, and Delete actions.
 * Built with shadcn UI components for consistency.
 * 
 * @example
 * ```tsx
 * <ServiceCardWithActions
 *   service={service}
 *   onEdit={(service) => router.push(`/edit/${service.id}`)}
 *   onDelete={(service) => handleDelete(service)}
 *   viewHref={`/services/${service.id}`}
 *   editHref={`/dashboard/listings/${service.id}/edit`}
 * />
 * ```
 */
export function ServiceCardWithActions({
  service,
  cardConfig,
  onView,
  onEdit,
  onDelete,
  showActions = true,
  viewHref,
  editHref,
  serviceHref,
  showWishlist = false,
  showRating = true,
  onWishlistClick,
  onServiceClick,
  className,
}: ServiceCardWithActionsProps) {
  const handleView = React.useCallback(() => {
    if (onView) {
      onView(service)
    }
  }, [onView, service])

  const handleEdit = React.useCallback(() => {
    if (onEdit) {
      onEdit(service)
    }
  }, [onEdit, service])

  const handleDelete = React.useCallback(() => {
    if (onDelete) {
      onDelete(service)
    }
  }, [onDelete, service])

  const actionsButton = showActions ? (
    <div className="opacity-0 group-hover:opacity-100 transition-opacity">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            size="icon"
            className="h-8 w-8 bg-background/90 hover:bg-background shadow-sm border border-border"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
          >
            <span className="sr-only">Open menu</span>
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          <DropdownMenuLabel>Actions</DropdownMenuLabel>
          {(viewHref || onView) && (
            <DropdownMenuItem asChild={!!viewHref} onClick={!viewHref ? handleView : undefined}>
              {viewHref ? (
                <Link href={viewHref} className="flex items-center">
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Link>
              ) : (
                <>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </>
              )}
            </DropdownMenuItem>
          )}
          {(editHref || onEdit) && (
            <DropdownMenuItem asChild={!!editHref} onClick={!editHref ? handleEdit : undefined}>
              {editHref ? (
                <Link href={editHref} className="flex items-center">
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              ) : (
                <>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </>
              )}
            </DropdownMenuItem>
          )}
          {onDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleDelete()
                }}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  ) : null

  return (
    <div className={cn('relative group w-full h-full', className)}>
      <ServiceCard
        service={service}
        cardConfig={cardConfig}
        showWishlist={showWishlist}
        showRating={showRating}
        href={serviceHref}
        onServiceClick={onServiceClick}
        onWishlistClick={onWishlistClick}
        topRightSlot={actionsButton}
        className="w-full h-full"
      />
    </div>
  )
}

