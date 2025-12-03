'use client'

import * as React from 'react'
import { ServiceCard } from '@/components/ServiceCard'
import { type Service, type CardConfig } from '@/types'
import { ActionsMenuButton } from '@/components/ui/actions-menu-button'
import { Eye, Pencil, Trash2 } from 'lucide-react'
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
  const actions = React.useMemo(() => {
    const actionItems = []

    if (viewHref || onView) {
      actionItems.push({
        id: 'view',
        label: 'View',
        icon: <Eye className="h-4 w-4" />,
        href: viewHref,
        onClick: onView ? () => onView(service) : undefined,
      })
    }

    if (editHref || onEdit) {
      actionItems.push({
        id: 'edit',
        label: 'Edit',
        icon: <Pencil className="h-4 w-4" />,
        href: editHref,
        onClick: onEdit ? () => onEdit(service) : undefined,
      })
    }

    if (onDelete) {
      actionItems.push({
        id: 'delete',
        label: 'Delete',
        icon: <Trash2 className="h-4 w-4" />,
        onClick: () => onDelete(service),
        destructive: true,
        showSeparator: true,
      })
    }

    return actionItems
  }, [viewHref, onView, editHref, onEdit, onDelete, service])

  const actionsButton = showActions ? (
    <ActionsMenuButton
      actions={actions}
      showOnHover={true}
      stopPropagation={true}
    />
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

