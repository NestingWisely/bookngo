'use client'

import * as React from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import Link from 'next/link'
import { Users, Package, Star, TrendingUp } from 'lucide-react'
import { useRequireAuth } from '@/lib/auth'

export default function DashboardPage() {
  useRequireAuth()
  const [stats, setStats] = React.useState({
    listings: 0,
    reviews: 0,
    bookings: 0,
    averageRating: null as number | null,
  })
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/stats/dashboard')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setIsLoading(false)
    }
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
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              Manage your account and listings
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">My Listings</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">{stats.listings}</div>
                )}
                <p className="text-xs text-muted-foreground">
                  Active services
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Reviews</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">{stats.reviews}</div>
                )}
                <p className="text-xs text-muted-foreground">
                  Total reviews received
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Bookings</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">{stats.bookings}</div>
                )}
                <p className="text-xs text-muted-foreground">
                  Total bookings
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Rating</CardTitle>
                <Star className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {stats.averageRating ? stats.averageRating.toFixed(1) : '—'}
                  </div>
                )}
                <p className="text-xs text-muted-foreground">
                  Average rating
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>My Profile</CardTitle>
                <CardDescription>
                  Manage your account settings and profile information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/dashboard/profile">
                  <Button className="w-full">Manage Profile</Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>My Listings</CardTitle>
                <CardDescription>
                  View and manage your service listings
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/dashboard/listings">
                  <Button className="w-full">Manage Listings</Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Create Listing</CardTitle>
                <CardDescription>
                  Add a new service listing
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/dashboard/listings/new">
                  <Button className="w-full">Create New Listing</Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

