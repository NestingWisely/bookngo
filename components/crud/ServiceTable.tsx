'use client'

import * as React from 'react'
import { ColumnDef } from '@tanstack/react-table'
import { MoreHorizontal, Pencil, Trash2, Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DataTable } from './DataTable'
import { type Service } from '@/types'
import { format } from 'date-fns'

export interface ServiceTableProps {
  services: Service[]
  onEdit?: (service: Service) => void
  onDelete?: (service: Service) => void
  onView?: (service: Service) => void
  isLoading?: boolean
}

export function ServiceTable({
  services,
  onEdit,
  onDelete,
  onView,
  isLoading = false,
}: ServiceTableProps) {
  const columns: ColumnDef<Service>[] = React.useMemo(
    () => [
      {
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => (
          <div className="font-medium">{row.original.title}</div>
        ),
      },
      {
        accessorKey: 'user',
        header: 'Owner',
        cell: ({ row }) => {
          const user = row.original.user
          return user ? `${user.first_name} ${user.last_name}`.trim() : '—'
        },
      },
      {
        accessorKey: 'category',
        header: 'Category',
        cell: ({ row }) => {
          const category = row.original.category
          return category?.name || '—'
        },
      },
      {
        accessorKey: 'price',
        header: 'Price',
        cell: ({ row }) => {
          const service = row.original
          return `$${service.price} / ${service.priceUnit}`
        },
      },
      {
        accessorKey: 'rating',
        header: 'Rating',
        cell: ({ row }) => {
          const rating = row.original.rating
          return rating ? `${rating.toFixed(1)} ⭐` : '—'
        },
      },
      {
        accessorKey: 'reviewCount',
        header: 'Reviews',
        cell: ({ row }) => {
          const count = row.original.reviewCount || 0
          return count > 0 ? `${count} reviews` : 'No reviews'
        },
      },
      {
        accessorKey: 'created_at',
        header: 'Created',
        cell: ({ row }) => {
          const date = row.original.created_at
          return date
            ? format(new Date(date), 'MMM d, yyyy')
            : <span className="text-muted-foreground">—</span>
        },
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const service = row.original

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-8 w-8 p-0">
                  <span className="sr-only">Open menu</span>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                {onView && (
                  <DropdownMenuItem onClick={() => onView(service)}>
                    <Eye className="mr-2 h-4 w-4" />
                    View
                  </DropdownMenuItem>
                )}
                {onEdit && (
                  <DropdownMenuItem onClick={() => onEdit(service)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                {onDelete && (
                  <DropdownMenuItem
                    onClick={() => onDelete(service)}
                    className="text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [onEdit, onDelete, onView]
  )

  return (
    <DataTable
      columns={columns}
      data={services}
      searchKey="title"
      searchPlaceholder="Search services..."
    />
  )
}

