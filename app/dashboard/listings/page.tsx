'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/crud'
import { ColumnDef } from '@tanstack/react-table'
import { type Service } from '@/types'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Eye, MoreHorizontal } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Link from 'next/link'
import { format } from 'date-fns'

export default function MyListingsPage() {
  const [listings, setListings] = useState<Service[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchListings()
  }, [])

  const fetchListings = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/services')
      const data = await response.json()
      
      if (response.ok) {
        setListings(data || [])
      } else {
        toast.error('Failed to fetch listings')
      }
    } catch (error) {
      console.error('Error fetching listings:', error)
      toast.error('Failed to fetch listings')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async (listing: Service) => {
    if (!confirm(`Are you sure you want to delete "${listing.title}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/services/${listing.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Listing deleted successfully')
        fetchListings()
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to delete listing')
      }
    } catch (error) {
      console.error('Error deleting listing:', error)
      toast.error('Failed to delete listing')
    }
  }

  const columns: ColumnDef<Service>[] = [
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div className="font-medium">{row.original.title}</div>
      ),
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
          : '—'
      },
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const listing = row.original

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
              <DropdownMenuItem asChild>
                <Link href={`/services/${listing.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  View
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/listings/${listing.id}/edit`}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleDelete(listing)}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Header
        navigationItems={[
          { label: 'Homes', href: '/', active: false },
          { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
          { label: 'Services', href: '/services', badge: 'NEW', active: false },
        ]}
        searchConfig={{
          showSearch: true,
          mobilePlaceholder: 'Anywhere · Any week · Add guests',
        }}
        showThemeToggle={true}
        showUserMenu={true}
        showSearch={true}
      />

      <div className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-foreground">My Listings</h1>
              <p className="text-muted-foreground mt-2">
                Manage your service listings
              </p>
            </div>
            <Link href="/dashboard/listings/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Listing
              </Button>
            </Link>
          </div>

          <Card>
            <CardContent className="pt-6">
              <DataTable
                columns={columns}
                data={listings}
                searchKey="title"
                searchPlaceholder="Search listings..."
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

