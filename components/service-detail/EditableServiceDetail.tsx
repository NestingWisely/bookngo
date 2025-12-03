'use client'

import * as React from 'react'
import { useState } from 'react'
import { useAuth } from '@/lib/auth'
import { type Service } from '@/types'
import { EditableServiceField } from './EditableServiceField'
import { TextFieldEditModal } from '@/components/crud/TextFieldEditModal'
import { NumberFieldEditModal } from '@/components/crud/NumberFieldEditModal'
import { LocationForm } from '@/components/crud/LocationForm'
import { FieldEditModal } from '@/components/crud/FieldEditModal'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useForm } from 'react-hook-form'
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form'
import { toast } from 'sonner'
import { format } from 'date-fns'

export interface EditableServiceDetailProps {
  service: Service
  onUpdate: (updates: Partial<Service>) => Promise<void>
  className?: string
}

export function EditableServiceDetail({
  service,
  onUpdate,
  className,
}: EditableServiceDetailProps) {
  const { user } = useAuth()
  const isOwner = user?.id === service.user_id

  const [titleModalOpen, setTitleModalOpen] = useState(false)
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false)
  const [fullDescriptionModalOpen, setFullDescriptionModalOpen] = useState(false)
  const [priceModalOpen, setPriceModalOpen] = useState(false)
  const [locationModalOpen, setLocationModalOpen] = useState(false)

  const handleTitleUpdate = async (value: string) => {
    try {
      await onUpdate({ title: value })
      toast.success('Title updated successfully')
    } catch (error) {
      console.error('Error updating title:', error)
      toast.error('Failed to update title')
    }
  }

  const handleDescriptionUpdate = async (value: string) => {
    try {
      await onUpdate({ description: value })
      toast.success('Description updated successfully')
    } catch (error) {
      console.error('Error updating description:', error)
      toast.error('Failed to update description')
    }
  }

  const handleFullDescriptionUpdate = async (value: string) => {
    try {
      await onUpdate({ fullDescription: value })
      toast.success('Full description updated successfully')
    } catch (error) {
      console.error('Error updating full description:', error)
      toast.error('Failed to update full description')
    }
  }

  const handlePriceUpdate = async (value: number) => {
    try {
      await onUpdate({ price: value })
      toast.success('Price updated successfully')
    } catch (error) {
      console.error('Error updating price:', error)
      toast.error('Failed to update price')
    }
  }

  const handleLocationUpdate = async (locationInfo: any) => {
    try {
      await onUpdate({ locationInfo })
      toast.success('Location updated successfully')
    } catch (error) {
      console.error('Error updating location:', error)
      toast.error('Failed to update location')
    }
  }

  if (!isOwner) {
    return null
  }

  return (
    <div className={className}>
      <EditableServiceField
        label="Title"
        value={service.title}
        onEdit={() => setTitleModalOpen(true)}
        editable={isOwner}
      />

      <TextFieldEditModal
        open={titleModalOpen}
        onOpenChange={setTitleModalOpen}
        title="Edit Title"
        description="Update the service title"
        label="Title"
        value={service.title}
        onSave={handleTitleUpdate}
        required
      />

      <EditableServiceField
        label="Description"
        value={service.description || 'No description'}
        onEdit={() => setDescriptionModalOpen(true)}
        editable={isOwner}
        className="mt-4"
      />

      <TextFieldEditModal
        open={descriptionModalOpen}
        onOpenChange={setDescriptionModalOpen}
        title="Edit Description"
        description="Update the brief description"
        label="Description"
        value={service.description || ''}
        onSave={handleDescriptionUpdate}
        multiline
        rows={3}
      />

      <EditableServiceField
        label="Full Description"
        value={service.fullDescription || 'No full description'}
        onEdit={() => setFullDescriptionModalOpen(true)}
        editable={isOwner}
        className="mt-4"
      />

      <TextFieldEditModal
        open={fullDescriptionModalOpen}
        onOpenChange={setFullDescriptionModalOpen}
        title="Edit Full Description"
        description="Update the full service description"
        label="Full Description"
        value={service.fullDescription || ''}
        onSave={handleFullDescriptionUpdate}
        multiline
        rows={6}
      />

      <EditableServiceField
        label="Price"
        value={`$${service.price} / ${service.priceUnit}`}
        onEdit={() => setPriceModalOpen(true)}
        editable={isOwner}
        className="mt-4"
      />

      <NumberFieldEditModal
        open={priceModalOpen}
        onOpenChange={setPriceModalOpen}
        title="Edit Price"
        description="Update the service price"
        label="Price"
        value={service.price}
        onSave={handlePriceUpdate}
        step={0.01}
        min={0}
      />

      <EditableServiceField
        label="Location"
        value={
          service.locationInfo?.address
            ? `${service.locationInfo.address}, ${service.locationInfo.city || ''}, ${service.locationInfo.state || ''} ${service.locationInfo.zipCode || ''}`.trim()
            : service.location || 'No location set'
        }
        onEdit={() => setLocationModalOpen(true)}
        editable={isOwner}
        className="mt-4"
      />

      <FieldEditModal
        open={locationModalOpen}
        onOpenChange={setLocationModalOpen}
        title="Edit Location"
        description="Update the service location information"
        onSave={async () => {
          // LocationForm handles its own submission
        }}
        saveText=""
        cancelText="Close"
      >
        <LocationForm
          locationInfo={service.locationInfo}
          onSubmit={async (data) => {
            await handleLocationUpdate(data)
            setLocationModalOpen(false)
          }}
          onCancel={() => setLocationModalOpen(false)}
        />
      </FieldEditModal>
    </div>
  )
}

