'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { ServiceCard } from '@/components/ServiceCard'
import { Pagination } from '@/components/crud/Pagination'
import { type Service } from '@/types'
import { useState, useEffect } from 'react'

interface UserServicesClientProps {
  userId: string
  initialServices: Service[]
  initialPagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export function UserServicesClient({
  userId,
  initialServices,
  initialPagination,
}: UserServicesClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [services, setServices] = useState<Service[]>(initialServices)
  const [pagination, setPagination] = useState(initialPagination)
  const [isLoading, setIsLoading] = useState(false)

  // Fetch data when URL changes (browser back/forward)
  useEffect(() => {
    const fetchServices = async () => {
      const page = parseInt(searchParams.get('page') || '1')
      const limit = parseInt(searchParams.get('limit') || '12')

      setIsLoading(true)
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
          user_id: userId,
        })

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
  }, [searchParams, userId])

  const handlePageChange = (newPage: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', newPage.toString())
    router.push(`/users/${userId}?${params.toString()}`)
  }

  const handlePageSizeChange = (pageSize: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('page', '1')
    params.set('limit', pageSize.toString())
    router.push(`/users/${userId}?${params.toString()}`)
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {Array.from({ length: pagination.limit }).map((_, i) => (
          <div
            key={i}
            className="h-[300px] bg-muted animate-pulse rounded-lg"
          />
        ))}
      </div>
    )
  }

  if (services.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground text-lg">
          This user hasn't listed any services yet.
        </p>
      </div>
    )
  }

  return (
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
      {pagination.totalPages > 1 && (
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
      )}
    </>
  )
}

