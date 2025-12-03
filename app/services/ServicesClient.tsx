'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { ServiceCard } from '@/components/ServiceCard'
import { Pagination } from '@/components/crud/Pagination'
import { type Service, type Category } from '@/types'
import { useState, useEffect } from 'react'

interface ServicesClientProps {
  initialServices: Service[]
  initialPagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  categories: Category[]
  selectedCategorySlug?: string
}

export function ServicesClient({
  initialServices,
  initialPagination,
  categories,
  selectedCategorySlug,
}: ServicesClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [services, setServices] = useState<Service[]>(initialServices)
  const [pagination, setPagination] = useState(initialPagination)
  const [isLoading, setIsLoading] = useState(false)

  // Update URL and fetch new data when pagination changes
  const updateURL = (newPage: number, newLimit?: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', newPage.toString())
    if (newLimit) {
      params.set('limit', newLimit.toString())
    }
    router.push(`/services?${params.toString()}`)
  }

  const handlePageChange = (page: number) => {
    setIsLoading(true)
    updateURL(page)
  }

  const handlePageSizeChange = (pageSize: number) => {
    setIsLoading(true)
    updateURL(1, pageSize)
  }

  // Fetch data when URL changes (browser back/forward)
  useEffect(() => {
    const fetchServices = async () => {
      const page = parseInt(searchParams.get('page') || '1')
      const limit = parseInt(searchParams.get('limit') || '12')
      const category = searchParams.get('category') || ''
      const search = searchParams.get('search') || ''

      setIsLoading(true)
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
        })
        if (category) params.set('category', category)
        if (search) params.set('search', search)

        const response = await fetch(`/api/services?${params.toString()}`)
        const data = await response.json()

        if (response.ok) {
          setServices(data.services || [])
          setPagination(data.pagination || initialPagination)
        }
      } catch (error) {
        console.error('Error fetching services:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchServices()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  return (
    <>
      {/* Category Filter */}
      <div className="mb-8">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setIsLoading(true)
              router.push('/services')
            }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              !selectedCategorySlug
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            All Categories
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => {
                setIsLoading(true)
                router.push(`/services?category=${category.slug}`)
              }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                selectedCategorySlug === category.slug
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {/* Services Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: pagination.limit }).map((_, i) => (
            <div
              key={i}
              className="h-[300px] bg-muted animate-pulse rounded-lg"
            />
          ))}
        </div>
      ) : services.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                href={`/services/${service.id}`}
                showWishlist={true}
                showRating={true}
              />
            ))}
          </div>
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            pageSize={pagination.limit}
            totalItems={pagination.total}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            pageSizeOptions={[12, 24, 48, 96]}
            showPageSizeSelector={true}
            showItemCount={true}
          />
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-muted-foreground text-lg">
            {selectedCategorySlug
              ? `No services found in ${categories.find(c => c.slug === selectedCategorySlug)?.name || 'this'} category.`
              : 'No services found.'}
          </p>
        </div>
      )}
    </>
  )
}

