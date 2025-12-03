'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { UserForm } from '@/components/crud'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { useRequireAdmin } from '@/lib/auth'
import Link from 'next/link'

export default function CreateUserPage() {
  useRequireAdmin()
  const router = useRouter()

  const handleSubmit = async (data: any) => {
    try {
      // First create auth user
      const authResponse = await fetch('/api/auth/create-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: data.email,
          password: 'TempPassword123!', // TODO: Generate secure temp password
          userData: {
            first_name: data.first_name,
            last_name: data.last_name,
            phone: data.phone,
            location: data.location,
            avatar_url: data.avatar_url,
          },
        }),
      })

      if (!authResponse.ok) {
        const error = await authResponse.json()
        throw new Error(error.error || 'Failed to create user')
      }

      const authData = await authResponse.json()

      // Then create user profile
      const userResponse = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          id: authData.userId,
        }),
      })

      if (!userResponse.ok) {
        const error = await userResponse.json()
        throw new Error(error.error || 'Failed to create user profile')
      }

      toast.success('User created successfully!')
      router.push(`/admin/users/${authData.userId}`)
    } catch (error: any) {
      console.error('Error creating user:', error)
      toast.error(error.message || 'Failed to create user')
      throw error
    }
  }

  const handleCancel = () => {
    router.push('/admin/users')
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
          <div className="mb-6">
            <Link href="/admin/users">
              <Button variant="ghost" className="mb-4">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Users
              </Button>
            </Link>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Create New User</CardTitle>
              <CardDescription>
                Create a new user account
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UserForm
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

