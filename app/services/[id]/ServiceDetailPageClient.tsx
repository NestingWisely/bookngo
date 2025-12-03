'use client'

import * as React from 'react'
import { useAuth } from '@/lib/auth'
import { type Service } from '@/types'
import { ServiceDetailClient } from '@/components/service-detail/ServiceDetailClient'
import { toast } from 'sonner'

export interface ServiceDetailPageClientProps {
  service: Service
  onServiceUpdate?: (service: Service) => void
}

export function ServiceDetailPageClient({
  service: initialService,
  onServiceUpdate,
}: ServiceDetailPageClientProps) {
  const { user } = useAuth()
  const [service, setService] = React.useState<Service>(initialService)

  const handleUpdate = async (updates: Partial<Service>) => {
    try {
      // Prepare update payload
      const updatePayload: any = {}
      
      // Only include defined fields
      Object.keys(updates).forEach((key) => {
        const value = updates[key as keyof Service]
        if (value !== undefined) {
          updatePayload[key] = value
        }
      })

      const response = await fetch(`/api/services/${service.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatePayload),
      })

      const data = await response.json()

      if (response.ok) {
        // Fetch updated service to ensure we have all data
        const refreshResponse = await fetch(`/api/services/${service.id}`)
        if (refreshResponse.ok) {
          const refreshedData = await refreshResponse.json()
          setService(refreshedData)
          if (onServiceUpdate) {
            onServiceUpdate(refreshedData)
          }
        } else {
          // Fallback to merging updates if refresh fails
          const updatedService = { ...service, ...updates }
          setService(updatedService)
          if (onServiceUpdate) {
            onServiceUpdate(updatedService)
          }
        }
        toast.success('Service updated successfully')
      } else {
        console.error('Update failed:', data)
        toast.error(data.error || data.details || 'Failed to update service')
      }
    } catch (error) {
      console.error('Error updating service:', error)
      toast.error('Failed to update service')
      throw error // Re-throw to let caller handle it
    }
  }

  React.useEffect(() => {
    setService(initialService)
  }, [initialService])

  const isOwner = user?.id === service.user_id

  if (!isOwner || !user) {
    return null
  }

  return (
    <div className="mb-8 p-6 border rounded-lg bg-muted/50">
      <ServiceDetailClient
        service={service}
        onUpdate={handleUpdate}
      />
    </div>
  )
}

