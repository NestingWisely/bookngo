'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from './AuthContext'
import { isAdminClient } from '@/lib/rbac/permissions-client'

export function useRequireAdmin() {
  const { user, userProfile, isLoading } = useAuth()
  const router = useRouter()
  const [isChecking, setIsChecking] = useState(true)
  const [hasAccess, setHasAccess] = useState(false)

  useEffect(() => {
    async function checkAdminAccess() {
      if (isLoading) return

      if (!user) {
        router.push('/login')
        return
      }

      try {
        // Check if user has admin role using enterprise RBAC (client-side)
        const adminCheck = await isAdminClient()
        setHasAccess(adminCheck)
        
        if (!adminCheck) {
          router.push('/dashboard')
        }
      } catch (error) {
        console.error('Error checking admin access:', error)
        router.push('/dashboard')
      } finally {
        setIsChecking(false)
      }
    }

    checkAdminAccess()
  }, [user, userProfile, isLoading, router])

  return { user, userProfile, isLoading: isLoading || isChecking, hasAccess }
}

