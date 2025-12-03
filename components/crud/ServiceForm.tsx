'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { serviceSchema } from '@/lib/validations/schemas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { type Service, type Category } from '@/types'
import { cn } from '@/lib/utils'
import { LocationForm } from './LocationForm'

export type ServiceFormData = z.infer<typeof serviceSchema>

export interface ServiceFormProps {
  service?: Service
  onSubmit: (data: any) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  className?: string
}

export function ServiceForm({
  service,
  onSubmit,
  onCancel,
  isLoading = false,
  className,
}: ServiceFormProps) {
  const [categories, setCategories] = React.useState<Category[]>([])

  React.useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('/api/categories')
        if (response.ok) {
          const data = await response.json()
          setCategories(data || [])
        }
      } catch (error) {
        console.error('Error fetching categories:', error)
      }
    }
    fetchCategories()
  }, [])

  const form = useForm<ServiceFormData>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      title: service?.title || '',
      description: service?.description || '',
      fullDescription: service?.fullDescription || '',
      shortDescription: service?.shortDescription || '',
      price: service?.price || 0,
      priceUnit: service?.priceUnit || 'group',
      location: service?.location || '',
      category_id: service?.category_id || null,
      serviceType: service?.serviceType || '',
      serviceLocation: service?.serviceLocation || '',
      availability: service?.availability || 'available',
      cancellationPolicy: service?.cancellationPolicy || null,
      guestRequirements: service?.guestRequirements || null,
      accessibility: service?.accessibility || null,
      locationInfo: service?.locationInfo || null,
    },
  })

  React.useEffect(() => {
    if (service) {
      form.reset({
        title: service.title || '',
        description: service.description || '',
        fullDescription: service.fullDescription || '',
        shortDescription: service.shortDescription || '',
        price: service.price || 0,
        priceUnit: service.priceUnit || 'group',
        location: service.location || '',
        category_id: service.category_id || null,
        serviceType: service.serviceType || '',
        serviceLocation: service.serviceLocation || '',
        availability: service.availability || 'available',
        cancellationPolicy: service.cancellationPolicy || null,
        guestRequirements: service.guestRequirements || null,
        accessibility: service.accessibility || null,
        locationInfo: service.locationInfo || null,
      })
    }
  }, [service, form])

  const handleSubmit = async (data: ServiceFormData) => {
    try {
      // Ensure all required fields are present
      const submitData = {
        ...data,
        price: Number(data.price) || 0,
        priceUnit: data.priceUnit || 'group',
      }
      await onSubmit(submitData)
    } catch (error) {
      console.error('Error submitting form:', error)
      throw error // Re-throw to let the form handle it
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={cn('space-y-6', className)}
      >
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Service title" {...field} disabled={isLoading} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Brief description"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="fullDescription"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Full service description"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                  rows={6}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...field}
                    onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="priceUnit"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price Unit</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={isLoading}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="group">Group</SelectItem>
                    <SelectItem value="guest">Guest</SelectItem>
                    <SelectItem value="person">Person</SelectItem>
                    <SelectItem value="hour">Hour</SelectItem>
                    <SelectItem value="day">Day</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="category_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value || undefined}
                disabled={isLoading}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4">
          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location (Simple)</FormLabel>
                <FormDescription>
                  Simple location string (e.g., "City, State"). For detailed address, use the location form below.
                </FormDescription>
                <FormControl>
                  <Input
                    placeholder="City, State"
                    {...field}
                    value={field.value || ''}
                    disabled={isLoading}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
            <div className="mb-2">
              <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Detailed Location
              </label>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                Use the location form to set a complete address
              </p>
            </div>
            <LocationForm
              locationInfo={(() => {
                const loc = form.watch('locationInfo')
                if (!loc) return undefined
                return {
                  ...loc,
                  serviceAreas: loc.serviceAreas ?? undefined,
                  address: loc.address ?? undefined,
                  city: loc.city ?? undefined,
                  state: loc.state ?? undefined,
                  zipCode: loc.zipCode ?? undefined,
                }
              })()}
              onSubmit={async (data) => {
                form.setValue('locationInfo', data)
              }}
              isLoading={isLoading}
              className="border rounded-lg p-4"
              embedded={true}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {service ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              service ? 'Update Service' : 'Create Service'
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}

