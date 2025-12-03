'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from './AuthContext'

export function useRequireAdmin() {
  const { user, userProfile, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.push('/login')
      } else {
        // Check if user is admin (you'll need to implement role checking)
        // For now, we'll allow access - implement proper role checking later
        // const isAdmin = userProfile?.role === 'admin'
        // if (!isAdmin) {
        //   router.push('/dashboard')
        // }
      }
    }
  }, [user, userProfile, isLoading, router])

  return { user, userProfile, isLoading }
}

