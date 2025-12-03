'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { locationInfoSchema } from '@/lib/validations/schemas'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Loader2, MapPin } from 'lucide-react'
import { type LocationInfo } from '@/types'
import { cn } from '@/lib/utils'
import { z } from 'zod'
import { LocationPicker } from './LocationPicker'

export type LocationFormData = z.infer<typeof locationInfoSchema>

export interface LocationFormProps {
  locationInfo?: LocationInfo | null
  onSubmit: (data: LocationFormData) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  className?: string
  embedded?: boolean // If true, don't render form wrapper (for use inside other forms)
}

export function LocationForm({
  locationInfo,
  onSubmit,
  onCancel,
  isLoading = false,
  className,
  embedded = false,
}: LocationFormProps) {
  const [showLocationPicker, setShowLocationPicker] = React.useState(false)

  const form = useForm<LocationFormData>({
    resolver: zodResolver(locationInfoSchema),
    defaultValues: {
      serviceAreas: locationInfo?.serviceAreas || undefined,
      canComeToYou: locationInfo?.canComeToYou || false,
      canComeToMe: locationInfo?.canComeToMe || false,
      address: locationInfo?.address || '',
      city: locationInfo?.city || '',
      state: locationInfo?.state || '',
      zipCode: locationInfo?.zipCode || '',
    },
  })

  React.useEffect(() => {
    if (locationInfo) {
      form.reset({
        serviceAreas: locationInfo.serviceAreas || undefined,
        canComeToYou: locationInfo.canComeToYou || false,
        canComeToMe: locationInfo.canComeToMe || false,
        address: locationInfo.address || '',
        city: locationInfo.city || '',
        state: locationInfo.state || '',
        zipCode: locationInfo.zipCode || '',
      })
    }
  }, [locationInfo, form])

  const handleSubmit = async (data: LocationFormData) => {
    await onSubmit(data)
  }

  const handleLocationSelect = (location: {
    address: string
    city: string
    state: string
    zipCode: string
    lat?: number
    lng?: number
  }) => {
    form.setValue('address', location.address)
    form.setValue('city', location.city)
    form.setValue('state', location.state)
    form.setValue('zipCode', location.zipCode)
    setShowLocationPicker(false)
  }

  if (showLocationPicker) {
    return (
      <div className={cn('space-y-4', className)}>
        <LocationPicker
          locationInfo={locationInfo}
          onLocationSelect={handleLocationSelect}
          onCancel={() => setShowLocationPicker(false)}
        />
      </div>
    )
  }

  const formFields = (
    <>
      <div className="space-y-2">
        <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
          Location
        </label>
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowLocationPicker(true)}
          className="w-full"
          disabled={isLoading}
        >
          <MapPin className="mr-2 h-4 w-4" />
          {form.watch('address') || 'Search and Select Location on Map'}
        </Button>
        {form.watch('address') && (
          <p className="text-sm text-muted-foreground">
            {form.watch('address')}
            {form.watch('city') && `, ${form.watch('city')}`}
            {form.watch('state') && `, ${form.watch('state')}`}
            {form.watch('zipCode') && ` ${form.watch('zipCode')}`}
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Street Address</FormLabel>
              <FormControl>
                <Input
                  placeholder="123 Main St"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>City</FormLabel>
              <FormControl>
                <Input
                  placeholder="City"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          control={form.control}
          name="state"
          render={({ field }) => (
            <FormItem>
              <FormLabel>State</FormLabel>
              <FormControl>
                <Input
                  placeholder="State"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="zipCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Zip Code</FormLabel>
              <FormControl>
                <Input
                  placeholder="12345"
                  {...field}
                  value={field.value || ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="space-y-4">
        <FormField
          control={form.control}
          name="canComeToYou"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>I can come to you</FormLabel>
                <FormDescription>
                  Service provider can travel to the customer's location
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="canComeToMe"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  disabled={isLoading}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Customer can come to me</FormLabel>
                <FormDescription>
                  Service is provided at the provider's location
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
      </div>

      {!embedded && (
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
                Saving...
              </>
            ) : (
              'Save Location'
            )}
          </Button>
        </div>
      )}
    </>
  )

  if (embedded) {
    return (
      <Form {...form}>
        <div className={cn('space-y-6', className)}>
          {formFields}
        </div>
      </Form>
    )
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={cn('space-y-6', className)}
      >
        {formFields}
      </form>
    </Form>
  )
}
