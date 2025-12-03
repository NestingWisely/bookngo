'use client'

import * as React from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { UserDetailView } from '@/components/crud'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { ArrowLeft } from 'lucide-react'
import { useRequireAdmin } from '@/lib/auth'
import { type User, type Service } from '@/types'

export default function UserDetailPage() {
  useRequireAdmin()
  const params = useParams()
  const router = useRouter()
  const userId = params.id as string

  const [user, setUser] = React.useState<User | null>(null)
  const [services, setServices] = React.useState<Service[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    if (userId) {
      fetchUser()
      fetchUserServices()
    }
  }, [userId])

  const fetchUser = async () => {
    setIsLoading(true)
    try {
      const response = await fetch(`/api/users/${userId}`)
      if (response.ok) {
        const data = await response.json()
        setUser(data)
      } else {
        toast.error('Failed to fetch user')
      }
    } catch (error) {
      console.error('Error fetching user:', error)
      toast.error('Failed to fetch user')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUserServices = async () => {
    try {
      const response = await fetch(`/api/services?user_id=${userId}&limit=100`)
      if (response.ok) {
        const data = await response.json()
        setServices(data.services || [])
      }
    } catch (error) {
      console.error('Error fetching user services:', error)
    }
  }

  const handleEdit = () => {
    router.push(`/admin/users/${userId}/edit`)
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete user "${user?.first_name} ${user?.last_name}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('User deleted successfully')
        router.push('/admin/users')
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to delete user')
      }
    } catch (error) {
      console.error('Error deleting user:', error)
      toast.error('Failed to delete user')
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
          <div className="mb-6">
            <Button
              variant="ghost"
              onClick={() => router.push('/admin/users')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Users
            </Button>
          </div>

          <UserDetailView
            user={user}
            services={services}
            isLoading={isLoading}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

