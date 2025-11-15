'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { UserForm } from '@/components/crud'
import { type User } from '@/types'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const supabase = createClient()
        const { data: { user: authUser } } = await supabase.auth.getUser()
        
        if (authUser) {
          const response = await fetch(`/api/users/${authUser.id}`)
          const data = await response.json()
          
          if (response.ok) {
            setUser(data)
          }
        }
      } catch (error) {
        console.error('Error fetching user:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchUser()
  }, [])

  const handleUpdate = async (formData: any) => {
    if (!user) return

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        toast.success('Profile updated successfully')
        setUser(data)
      } else {
        toast.error(data.error || 'Failed to update profile')
      }
    } catch (error) {
      console.error('Error updating profile:', error)
      toast.error('Failed to update profile')
    }
  }

  if (isLoading) {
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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  if (!user) {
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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground">User not found</p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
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
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold text-foreground">My Profile</h1>
            <p className="text-muted-foreground mt-2">
              Manage your account information
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                Update your personal information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UserForm
                user={user}
                onSubmit={handleUpdate}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

