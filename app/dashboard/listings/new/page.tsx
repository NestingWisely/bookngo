'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ServiceForm } from '@/components/crud'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { useRequireAuth } from '@/lib/auth'

export default function CreateListingPage() {
  const router = useRouter()
  useRequireAuth()

  const handleSubmit = async (data: any) => {
    try {
      const response = await fetch('/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create listing')
      }

      toast.success('Listing created successfully!')
      router.push(`/dashboard/listings/${result.id}/edit`)
    } catch (error: any) {
      console.error('Error creating listing:', error)
      toast.error(error.message || 'Failed to create listing')
      throw error
    }
  }

  const handleCancel = () => {
    router.push('/dashboard/listings')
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
          <Card>
            <CardHeader>
              <CardTitle>Create New Listing</CardTitle>
              <CardDescription>
                Add a new service listing to your account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ServiceForm
                onSubmit={handleSubmit}
                onCancel={handleCancel}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

