'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { type User, type Service } from '@/types'
import { Mail, Phone, MapPin, Calendar, Package, Edit, Trash2 } from 'lucide-react'
import Link from 'next/link'

export interface UserDetailViewProps {
  user: User | null
  services?: Service[]
  isLoading?: boolean
  onEdit?: () => void
  onDelete?: () => void
  showActions?: boolean
  className?: string
}

export function UserDetailView({
  user,
  services = [],
  isLoading = false,
  onEdit,
  onDelete,
  showActions = true,
  className,
}: UserDetailViewProps) {
  if (isLoading) {
    return (
      <div className={className}>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!user) {
    return (
      <div className={className}>
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">User not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const getUserInitials = () => {
    return `${user.first_name[0]}${user.last_name[0]}`.toUpperCase()
  }

  const getUserDisplayName = () => {
    return `${user.first_name} ${user.last_name}`
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16">
                <AvatarImage src={undefined} alt={getUserDisplayName()} />
                <AvatarFallback className="text-lg">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{getUserDisplayName()}</CardTitle>
                <CardDescription className="mt-1">
                  User Account Details
                </CardDescription>
              </div>
            </div>
            {showActions && (
              <div className="flex items-center space-x-2">
                {onEdit && (
                  <Button variant="outline" size="sm" onClick={onEdit}>
                    <Edit className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                )}
                {onDelete && (
                  <Button variant="outline" size="sm" onClick={onDelete}>
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                )}
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Contact Information */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Contact Information</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{user.email}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Account Information */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Account Information</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">User ID</span>
                <span className="text-sm font-mono">{user.id}</span>
              </div>
              {user.created_at && (
                <div className="flex items-center space-x-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div className="flex-1">
                    <span className="text-sm text-muted-foreground">Member since </span>
                    <span className="text-sm">
                      {format(new Date(user.created_at), 'MMMM d, yyyy')}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Services */}
          {services.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">Services</h3>
                  <Badge variant="secondary">{services.length}</Badge>
                </div>
                <div className="space-y-2">
                  {services.slice(0, 5).map((service) => (
                    <Link
                      key={service.id}
                      href={`/services/${service.id}`}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <Package className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{service.title}</span>
                      </div>
                      <Badge variant="outline">
                        ${service.price}/{service.priceUnit}
                      </Badge>
                    </Link>
                  ))}
                  {services.length > 5 && (
                    <p className="text-sm text-muted-foreground text-center pt-2">
                      +{services.length - 5} more services
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

