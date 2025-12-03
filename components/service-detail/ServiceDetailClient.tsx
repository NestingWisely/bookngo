'use client'

import * as React from 'react'
import { useAuth } from '@/lib/auth'
import { type Service } from '@/types'
import { EditableServiceDetail } from './EditableServiceDetail'
import { Button } from '@/components/ui/button'
import { Pencil } from 'lucide-react'
import Link from 'next/link'

export interface ServiceDetailClientProps {
  service: Service
  onUpdate: (updates: Partial<Service>) => Promise<void>
  className?: string
}

export function ServiceDetailClient({
  service,
  onUpdate,
  className,
}: ServiceDetailClientProps) {
  const { user } = useAuth()
  const isOwner = user?.id === service.user_id

  if (!isOwner) {
    return null
  }

  return (
    <div className={className}>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Edit Service</h2>
          <p className="text-muted-foreground mt-1">
            Click on any field below to edit it
          </p>
        </div>
        <Link href={`/services/${service.id}/edit`}>
          <Button variant="outline">
            <Pencil className="mr-2 h-4 w-4" />
            Edit in Full Page
          </Button>
        </Link>
      </div>

      <EditableServiceDetail
        service={service}
        onUpdate={onUpdate}
      />
    </div>
  )
}

