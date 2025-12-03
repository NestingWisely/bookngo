'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ServiceDetailView } from '@/components/crud'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { useRequireAdmin } from '@/lib/auth'
import { type Service } from '@/types'

export default function ListingDetailPage() {
  useRequireAdmin()
  const params = useParams()
  const router = useRouter()
  const listingId = params.id as string

  const [service, setService] = React.useState<Service | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    if (listingId) {
      fetchService()
    }
  }, [listingId])

  const fetchService = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/services/${listingId}`)
      if (response.ok) {
        const data = await response.json()
        setService(data)
      } else {
        toast.error('Failed to fetch listing')
      }
    } catch (error) {
      console.error('Error fetching listing:', error)
      toast.error('Failed to fetch listing')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEdit = () => {
    router.push(`/admin/listings/${listingId}/edit`)
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete listing "${service?.title}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/services/${listingId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Listing deleted successfully')
        router.push('/admin/listings')
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to delete listing')
      }
    } catch (error) {
      console.error('Error deleting listing:', error)
      toast.error('Failed to delete listing')
    }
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
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push('/admin/listings')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Listings
            </Button>
          </div>

          <ServiceDetailView
            service={service}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

