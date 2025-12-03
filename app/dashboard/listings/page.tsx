'use client'

import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ServiceCardWithActions, SearchBar, DeleteConfirmDialog } from '@/components/crud'
import { type Service } from '@/types'
import { toast } from 'sonner'
import { Plus, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useAuth, useRequireAuth } from '@/lib/auth'

const PAGE_SIZE = 24

function MyListingsPageContent() {
  useRequireAuth()
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [listings, setListings] = useState<Service[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [total, setTotal] = useState(0)
  const [searchQuery, setSearchQuery] = useState(searchParams.get('search') || '')
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedListing, setSelectedListing] = useState<Service | null>(null)
  const observerTarget = useRef<HTMLDivElement>(null)
  const isLoadingRef = useRef(false)

  // Update isLoadingRef when loading state changes
  useEffect(() => {
    isLoadingRef.current = isLoading || isLoadingMore
  }, [isLoading, isLoadingMore])

  const fetchListings = useCallback(async (page: number, reset: boolean = false) => {
    if (isLoadingRef.current) return

    if (reset) {
      setIsLoading(true)
      setCurrentPage(1)
      setListings([])
      setHasMore(true)
    } else {
      setIsLoadingMore(true)
    }

    try {
      if (!user?.id) {
        toast.error('You must be logged in to view your listings')
        return
      }

      const search = searchParams.get('search') || ''

      const params = new URLSearchParams({
        page: page.toString(),
        limit: PAGE_SIZE.toString(),
        user_id: user.id,
      })
      if (search.trim()) params.set('search', search.trim())

      const response = await fetch(`/api/services?${params.toString()}`)
      const data = await response.json()
      
      if (response.ok) {
        const newServices = data.services || []
        const pagination = data.pagination || {
          page,
          limit: PAGE_SIZE,
          total: 0,
          totalPages: 0,
        }

        setTotal(pagination.total)
        setCurrentPage(page)
        
        if (reset) {
          setListings(newServices)
          setHasMore(newServices.length === PAGE_SIZE && newServices.length < pagination.total)
        } else {
          setListings((prev) => {
            // Deduplicate by service ID to prevent duplicate keys
            const existingIds = new Set(prev.map(l => l.id))
            const uniqueNewServices = newServices.filter((s: Service) => !existingIds.has(s.id))
            const updatedListings = [...prev, ...uniqueNewServices]
            setHasMore(uniqueNewServices.length > 0 && uniqueNewServices.length === PAGE_SIZE && updatedListings.length < pagination.total)
            return updatedListings
          })
        }
      } else {
        toast.error('Failed to fetch listings')
        setHasMore(false)
      }
    } catch (error) {
      console.error('Error fetching listings:', error)
      toast.error('Failed to fetch listings')
      setHasMore(false)
    } finally {
      setIsLoading(false)
      setIsLoadingMore(false)
    }
  }, [searchParams, user?.id])

  // Initial load and when search changes
  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false)
      return
    }

    const search = searchParams.get('search') || ''
    setSearchQuery(search)
    
    // Reset and fetch
    setIsLoading(true)
    setCurrentPage(1)
    setListings([])
    setHasMore(true)
    
    const params = new URLSearchParams({
      page: '1',
      limit: PAGE_SIZE.toString(),
      user_id: user.id,
    })
    if (search.trim()) params.set('search', search.trim())

    fetch(`/api/services?${params.toString()}`)
      .then(res => res.json())
      .then(data => {
        if (data.services) {
          const pagination = data.pagination || { total: 0 }
          // Deduplicate services by ID
          const uniqueServices = Array.from(
            new Map(data.services.map((s: Service) => [s.id, s])).values()
          ) as Service[]
          setListings(uniqueServices)
          setTotal(pagination.total)
          setHasMore(uniqueServices.length === PAGE_SIZE && uniqueServices.length < pagination.total)
        }
      })
      .catch(error => {
        console.error('Error fetching listings:', error)
        toast.error('Failed to fetch listings')
      })
      .finally(() => {
        setIsLoading(false)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, user?.id])

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const target = observerTarget.current
    if (!target || !hasMore || isLoading || isLoadingMore) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (entry.isIntersecting && !isLoadingRef.current && hasMore) {
          fetchListings(currentPage + 1, false)
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0.1,
      }
    )

    observer.observe(target)

    return () => {
      observer.disconnect()
    }
  }, [hasMore, isLoading, isLoadingMore, currentPage, fetchListings])

  const handleDelete = (listing: Service) => {
    setSelectedListing(listing)
    setIsDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!selectedListing) return

    try {
      const response = await fetch(`/api/services/${selectedListing.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Listing deleted successfully')
        // Remove deleted listing from state
        setListings((prev) => prev.filter((l) => l.id !== selectedListing.id))
        setTotal((prev) => Math.max(0, prev - 1))
        setIsDeleteDialogOpen(false)
        setSelectedListing(null)
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to delete listing')
      }
    } catch (error) {
      console.error('Error deleting listing:', error)
      toast.error('Failed to delete listing')
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
  }

  const handleSearchSubmit = () => {
    const params = new URLSearchParams()
    if (searchQuery.trim()) {
      params.set('search', searchQuery.trim())
    }
    router.push(`/dashboard/listings?${params.toString()}`)
  }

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

          {/* Search Bar */}
          <div className="mb-6">
            <SearchBar
              searchValue={searchQuery}
              onSearchChange={handleSearchChange}
              onSearchSubmit={handleSearchSubmit}
              placeholder="Search listings by title or description..."
            />
          </div>

          {/* Results Count */}
          {!isLoading && total > 0 && (
            <div className="mb-4 text-sm text-muted-foreground">
              Showing {listings.length} of {total} listings
            </div>
          )}

          {/* Loading State - Initial Load */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-[215px] w-full rounded-lg" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))}
            </div>
          ) : listings.length > 0 ? (
            <>
              {/* Services Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch">
                {listings.map((listing) => (
                  <ServiceCardWithActions
                    key={listing.id}
                    service={listing}
                    showWishlist={false}
                    showRating={true}
                    viewHref={`/services/${listing.id}`}
                    editHref={`/dashboard/listings/${listing.id}/edit`}
                    onDelete={handleDelete}
                  />
                ))}
              </div>

              {/* Infinite Scroll Trigger & Loading More */}
              <div ref={observerTarget} className="mt-8 flex justify-center">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Loading more listings...</span>
                  </div>
                )}
                {!hasMore && listings.length > 0 && (
                  <p className="text-sm text-muted-foreground">
                    You've reached the end of the list
                  </p>
                )}
              </div>
            </>
          ) : (
            /* Empty State */
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg">
                {searchQuery
                  ? `No listings found matching "${searchQuery}"`
                  : 'No listings found. Create your first listing to get started!'}
              </p>
              {!searchQuery && (
                <Link href="/dashboard/listings/new">
                  <Button className="mt-4">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Listing
                  </Button>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={confirmDelete}
        itemName={selectedListing?.title}
        variant="single"
      />

      <Footer showBrand={true} />
    </main>
  )
}

export default function MyListingsPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex flex-col bg-background">
        <Header
          navigationItems={[
            { label: 'Homes', href: '/', active: false },
            { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
            { label: 'Services', href: '/services', badge: 'NEW', active: false },
          ]}
          showThemeToggle={true}
          showUserMenu={true}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Skeleton className="h-8 w-64 mx-auto mb-4" />
            <Skeleton className="h-4 w-48 mx-auto" />
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    }>
      <MyListingsPageContent />
    </Suspense>
  )
}

