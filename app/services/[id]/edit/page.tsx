'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { EditableServiceDetail } from '@/components/service-detail/EditableServiceDetail'
import { type Service } from '@/types'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'

export default function ServiceEditPage() {
  const { user } = useAuth()
  const params = useParams()
  const router = useRouter()
  const serviceId = params.id as string

  const [service, setService] = useState<Service | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchService = async () => {
      try {
        const response = await fetch(`/api/services/${serviceId}`)
        if (response.ok) {
          const data = await response.json()
          setService(data)
          
          // Check if user is the owner
          if (!user || user.id !== data.user_id) {
            toast.error('You do not have permission to edit this listing')
            router.push(`/services/${serviceId}`)
          }
        } else {
          toast.error('Failed to load service')
          router.push(`/services/${serviceId}`)
        }
      } catch (error) {
        console.error('Error fetching service:', error)
        toast.error('Failed to load service')
        router.push(`/services/${serviceId}`)
      } finally {
        setIsLoading(false)
      }
    }

    if (serviceId && user) {
      fetchService()
    }
  }, [serviceId, user, router])

  const handleUpdate = async (updates: Partial<Service>) => {
    if (!service) return

    try {
      const response = await fetch(`/api/services/${service.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      const data = await response.json()

      if (response.ok) {
        // Update local state
        setService({ ...service, ...updates })
        toast.success('Service updated successfully')
      } else {
        toast.error(data.error || 'Failed to update service')
      }
    } catch (error) {
      console.error('Error updating service:', error)
      toast.error('Failed to update service')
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
        <div className="flex-1">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
            <Skeleton className="h-8 w-64 mb-4" />
            <Skeleton className="h-4 w-96 mb-8" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  if (!service) {
    return null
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
          <h1 className="text-3xl font-semibold text-foreground">Edit Service</h1>
          <p className="text-muted-foreground mt-2">
            Click on any field to edit it
          </p>
        </div>

        <EditableServiceDetail
          service={service}
          onUpdate={handleUpdate}
        />
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

