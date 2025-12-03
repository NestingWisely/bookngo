'use client'

import * as React from 'react'
import { format } from 'date-fns'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { type Service, type ServicePackage, type Review } from '@/types'
import { 
  Calendar, 
  MapPin, 
  DollarSign, 
  Star, 
  Package, 
  Edit, 
  Trash2,
  Eye,
  TrendingUp
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

export interface ServiceDetailViewProps {
  service: Service | null
  isLoading?: boolean
  onEdit?: () => void
  onDelete?: () => void
  showActions?: boolean
  className?: string
}

export function ServiceDetailView({
  service,
  isLoading = false,
  onEdit,
  onDelete,
  showActions = true,
  className,
}: ServiceDetailViewProps) {
  if (isLoading) {
    return (
      <div className={className}>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32 mt-2" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!service) {
    return (
      <div className={className}>
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">Service not found</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl">{service.title}</CardTitle>
              <CardDescription className="mt-1">
                Service Listing Details
              </CardDescription>
            </div>
            {showActions && (
              <div className="flex items-center space-x-2">
                <Link href={`/services/${service.id}`}>
                  <Button variant="outline" size="sm">
                    <Eye className="mr-2 h-4 w-4" />
                    View
                  </Button>
                </Link>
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
        <CardContent>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="packages">Packages</TabsTrigger>
              <TabsTrigger value="reviews">Reviews</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-6">
              {/* Service Image */}
              {(service.image?.url || service.image_url) && (
                <div className="relative w-full h-64 rounded-lg overflow-hidden">
                  <Image
                    src={service.image?.url || service.image_url || ''}
                    alt={service.title}
                    fill
                    className="object-cover"
                  />
                </div>
              )}

              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-3">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm text-muted-foreground">Price</span>
                      <p className="text-sm font-medium">
                        ${service.price} / {service.priceUnit}
                      </p>
                    </div>
                  </div>
                  {service.rating && (
                    <div className="flex items-center space-x-3">
                      <Star className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-sm text-muted-foreground">Rating</span>
                        <p className="text-sm font-medium">
                          {service.rating.toFixed(1)} ({service.reviewCount || 0} reviews)
                        </p>
                      </div>
                    </div>
                  )}
                  {service.location && (
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-sm text-muted-foreground">Location</span>
                        <p className="text-sm font-medium">{service.location}</p>
                      </div>
                    </div>
                  )}
                  {service.created_at && (
                    <div className="flex items-center space-x-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <span className="text-sm text-muted-foreground">Created</span>
                        <p className="text-sm font-medium">
                          {format(new Date(service.created_at), 'MMMM d, yyyy')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Description */}
              {service.description && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Description</h3>
                  <p className="text-sm text-muted-foreground">{service.description}</p>
                </div>
              )}

              {service.fullDescription && (
                <div>
                  <h3 className="text-lg font-semibold mb-2">Full Description</h3>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {service.fullDescription}
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="packages" className="space-y-4 mt-6">
              {service.packages && service.packages.length > 0 ? (
                <div className="grid gap-4">
                  {service.packages.map((pkg) => (
                    <Card key={pkg.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold">{pkg.name}</h4>
                            {pkg.description && (
                              <p className="text-sm text-muted-foreground mt-1">
                                {pkg.description}
                              </p>
                            )}
                            <div className="flex items-center space-x-4 mt-3">
                              <Badge variant="secondary">
                                ${pkg.price} / {pkg.priceUnit}
                              </Badge>
                              {pkg.duration && (
                                <span className="text-sm text-muted-foreground">
                                  {pkg.duration}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No packages available
                </p>
              )}
            </TabsContent>

            <TabsContent value="reviews" className="space-y-4 mt-6">
              {service.reviews && service.reviews.length > 0 ? (
                <div className="space-y-4">
                  {service.reviews.slice(0, 10).map((review) => (
                    <Card key={review.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="font-semibold">{review.author}</span>
                              <div className="flex items-center">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < review.rating
                                        ? 'fill-yellow-400 text-yellow-400'
                                        : 'text-muted-foreground'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-sm text-muted-foreground">
                                {format(new Date(review.date), 'MMMM d, yyyy')}
                              </span>
                            </div>
                            <p className="text-sm">{review.text}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {service.reviews.length > 10 && (
                    <p className="text-center text-muted-foreground py-4">
                      +{service.reviews.length - 10} more reviews
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No reviews yet
                </p>
              )}
            </TabsContent>

            <TabsContent value="analytics" className="space-y-4 mt-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center space-x-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Total Reviews</p>
                        <p className="text-2xl font-bold">{service.reviewCount || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center space-x-2">
                      <Star className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Average Rating</p>
                        <p className="text-2xl font-bold">
                          {service.rating ? service.rating.toFixed(1) : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center space-x-2">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Packages</p>
                        <p className="text-2xl font-bold">
                          {service.packages?.length || 0}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

