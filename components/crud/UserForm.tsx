'use client'

import * as React from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Loader2 } from 'lucide-react'
import { type User, type Profile } from '@/types'
import { cn } from '@/lib/utils'
import { ImageUploader } from '@/components/image/ImageUploader'

const userFormSchema = z.object({
  id: z.string().uuid('ID must be a valid UUID').optional(),
  first_name: z.string().min(1, 'First name is required').max(100, 'First name must be less than 100 characters'),
  last_name: z.string().min(1, 'Last name is required').max(100, 'Last name must be less than 100 characters'),
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
  phone: z.string().max(20, 'Phone must be less than 20 characters').optional().nullable(),
  location: z.string().max(255, 'Location must be less than 255 characters').optional().nullable(),
})

export type UserFormData = z.infer<typeof userFormSchema>

export interface UserFormProps {
  user?: User
  profile?: Profile
  onSubmit: (data: UserFormData) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  className?: string
  onProfileUpdate?: (profile: Profile) => void
}

export function UserForm({
  user,
  profile,
  onSubmit,
  onCancel,
  isLoading = false,
  className,
  onProfileUpdate,
}: UserFormProps) {
  const form = useForm<UserFormData>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      first_name: user?.first_name || '',
      last_name: user?.last_name || '',
      email: user?.email || '',
      phone: profile?.phone || '',
      location: profile?.location || '',
    },
  })

  React.useEffect(() => {
    if (user) {
      form.setValue('first_name', user.first_name)
      form.setValue('last_name', user.last_name)
      form.setValue('email', user.email)
    }
    if (profile) {
      form.setValue('phone', profile.phone || '')
      form.setValue('location', profile.location || '')
    }
  }, [user, profile, form])

  const handleSubmit = async (data: UserFormData) => {
    await onSubmit(data)
  }

  const getUserInitials = () => {
    const firstName = form.watch('first_name') || user?.first_name || ''
    const lastName = form.watch('last_name') || user?.last_name || ''
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`.toUpperCase()
    }
    return 'U'
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleSubmit)}
        className={cn('space-y-6', className)}
      >
        {/* Avatar Upload */}
        {profile && (
          <div className="space-y-2">
            <Label>Avatar</Label>
            <ImageUploader
              currentImageUrl={profile?.avatar_image?.url}
              onImageChange={async (imageId, imageUrl) => {
                if (!profile) return
                try {
                  const response = await fetch(`/api/profiles/${profile.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ avatar_image_id: imageId || null }),
                  })

                  if (response.ok) {
                    const updatedProfile = await response.json()
                    // Ensure we have the avatar_image relation
                    if (updatedProfile && !updatedProfile.avatar_image && imageId) {
                      // If the response doesn't include the relation, refetch the profile
                      const refetchResponse = await fetch(`/api/profiles/${profile.id}`)
                      if (refetchResponse.ok) {
                        const refetchedProfile = await refetchResponse.json()
                        onProfileUpdate?.(refetchedProfile)
                      } else {
                        onProfileUpdate?.(updatedProfile)
                      }
                    } else {
                      onProfileUpdate?.(updatedProfile)
                    }
                  } else {
                    throw new Error('Failed to update avatar')
                  }
                } catch (error) {
                  console.error('Error updating avatar:', error)
                  throw error
                }
              }}
              variant="avatar"
              folder="avatars"
              title="Crop Avatar"
              description="Select the area to use for your avatar. The image will be cropped to a square (1:1 aspect ratio)."
            />
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <FormField
            control={form.control}
            name="first_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>First Name</FormLabel>
                <FormControl>
                  <Input placeholder="John" {...field} disabled={isLoading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="last_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Name</FormLabel>
                <FormControl>
                  <Input placeholder="Doe" {...field} disabled={isLoading} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="john.doe@example.com"
                  {...field}
                  disabled={isLoading || !!user}
                />
              </FormControl>
              <FormDescription>
                {user ? 'Email cannot be changed' : 'User email address'}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  {...field}
                  value={field.value ?? ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Location</FormLabel>
              <FormControl>
                <Input
                  placeholder="City, State"
                  {...field}
                  value={field.value ?? ''}
                  disabled={isLoading}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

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
                {user ? 'Updating...' : 'Creating...'}
              </>
            ) : (
              user ? 'Update User' : 'Create User'
            )}
          </Button>
        </div>
      </form>
    </Form>
  )
}

