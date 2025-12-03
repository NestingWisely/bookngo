'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useRequireAuth } from '@/lib/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ServiceForm } from '@/components/crud'
import { type Service } from '@/types'
import { toast } from 'sonner'

export default function EditListingPage() {
  useRequireAuth()
  const router = useRouter()
  const params = useParams()
  const listingId = params.id as string

  const [service, setService] = useState<Service | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchService = async () => {
      try {
        const response = await fetch(`/api/services/${listingId}`)
        if (response.ok) {
          const data = await response.json()
          setService(data)
        } else {
          toast.error('Failed to load service')
          router.push('/dashboard/listings')
        }
      } catch (error) {
        console.error('Error fetching service:', error)
        toast.error('Failed to load service')
        router.push('/dashboard/listings')
      } finally {
        setIsLoading(false)
      }
    }

    if (listingId) {
      fetchService()
    }
  }, [listingId, router])

  const handleUpdate = async (formData: any) => {
    if (!service) return

    setIsLoading(true)
    try {
      // Ensure we're sending valid data
      const updatePayload = {
        ...formData,
        // Convert null to undefined for optional fields
        description: formData.description || null,
        fullDescription: formData.fullDescription || null,
        shortDescription: formData.shortDescription || null,
        location: formData.location || null,
        category_id: formData.category_id || null,
        serviceType: formData.serviceType || null,
        serviceLocation: formData.serviceLocation || null,
        cancellationPolicy: formData.cancellationPolicy || null,
        guestRequirements: formData.guestRequirements || null,
        accessibility: formData.accessibility || null,
        locationInfo: formData.locationInfo || null,
      }

      const response = await fetch(`/api/services/${service.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Listing updated successfully')
        // Refresh the service data
        const refreshResponse = await fetch(`/api/services/${service.id}`)
        if (refreshResponse.ok) {
          const refreshedData = await refreshResponse.json()
          setService(refreshedData)
        }
        router.push('/dashboard/listings')
      } else {
        console.error('Update failed:', data)
        toast.error(data.error || data.details || 'Failed to update listing')
      }
    } catch (error) {
      console.error('Error updating listing:', error)
      toast.error('Failed to update listing')
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  if (!service) {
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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">Service not found</p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-foreground">Edit Listing</h1>
            <p className="text-muted-foreground mt-2">
              Update your service listing information
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Service Information</CardTitle>
              <CardDescription>
                Update your service details
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ServiceForm
                service={service}
                onSubmit={handleUpdate}
                onCancel={() => router.push('/dashboard/listings')}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

