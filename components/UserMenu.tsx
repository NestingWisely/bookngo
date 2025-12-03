'use client'

import Link from 'next/link'
import type React from 'react'
import { useEffect, useState } from 'react'
import { Menu, User, LogOut, Settings, UserCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { type UserMenuItem } from '@/types'
import { useAuth } from '@/lib/auth'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

interface UserMenuProps {
  items?: UserMenuItem[]
  triggerIcon?: React.ReactNode
  className?: string
}

export function UserMenu({ items, triggerIcon, className }: UserMenuProps) {
  const [mounted, setMounted] = useState(false)
  const { user, userProfile, signOut, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    setMounted(true)
  }, [])

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
    router.refresh()
  }

  // Get user initials for avatar fallback
  const getUserInitials = () => {
    if (userProfile?.first_name && userProfile?.last_name) {
      return `${userProfile.first_name[0]}${userProfile.last_name[0]}`.toUpperCase()
    }
    if (userProfile?.first_name) {
      return userProfile.first_name[0].toUpperCase()
    }
    if (user?.email) {
      return user.email[0].toUpperCase()
    }
    return 'U'
  }

  // Get user display name
  const getUserDisplayName = () => {
    if (userProfile?.first_name && userProfile?.last_name) {
      return `${userProfile.first_name} ${userProfile.last_name}`
    }
    if (userProfile?.first_name) {
      return userProfile.first_name
    }
    if (user?.email) {
      return user.email.split('@')[0]
    }
    return 'User'
  }

  // Default menu items for logged in users
  const defaultLoggedInItems: UserMenuItem[] = [
    { label: 'Profile', href: '/dashboard/profile', icon: <UserCircle className="h-4 w-4" /> },
    { label: 'My Listings', href: '/dashboard/listings', icon: <Settings className="h-4 w-4" /> },
    { label: '', separator: true },
    { label: 'Log out', onClick: handleSignOut, icon: <LogOut className="h-4 w-4" /> },
  ]

  // Default menu items for logged out users
  const defaultLoggedOutItems: UserMenuItem[] = items || [
    { label: 'Sign up', href: '/signup' },
    { label: 'Log in', href: '/login' },
    { label: 'Help', href: '/help', separator: true },
  ]

  const menuItems = user ? defaultLoggedInItems : defaultLoggedOutItems

  // Use default logged out items during SSR to ensure consistent rendering
  const displayMenuItems = mounted && !isLoading ? menuItems : defaultLoggedOutItems

  // Always render the same button structure to prevent hydration mismatch
  // Conditionally render content inside based on auth state
  const shouldShowAvatar = mounted && !isLoading && user && !triggerIcon

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className={className}>
        {triggerIcon ? (
          triggerIcon
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "flex items-center space-x-2 rounded-full border border-border hover:shadow-md transition-shadow",
              shouldShowAvatar ? "h-10 w-10 p-0" : "px-3 py-2"
            )}
            suppressHydrationWarning
          >
            {shouldShowAvatar ? (
              <Avatar className="h-8 w-8">
                <AvatarImage 
                  src={userProfile?.avatar_url || undefined} 
                  alt={getUserDisplayName()}
                  onError={(e) => {
                    // Fallback to initials if image fails to load
                    console.debug('Avatar image failed to load:', userProfile?.avatar_url)
                  }}
                />
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
            ) : (
              <>
                <Menu className="h-4 w-4" />
                <User className="h-4 w-4" />
              </>
            )}
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {mounted && !isLoading && user && (
          <>
            <DropdownMenuLabel className="px-2 py-1.5">
              <div className="flex flex-col space-y-0.5">
                <p className="text-sm font-semibold leading-none">{getUserDisplayName()}</p>
                <p className="text-xs text-muted-foreground truncate leading-none">{user.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
        {displayMenuItems.map((item, index) => (
          <div key={index}>
            {item.separator && index > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onClick={item.onClick}
              className={item.href ? 'cursor-pointer' : ''}
            >
              {item.href ? (
                <Link href={item.href} className="flex items-center w-full">
                  {item.icon && <span className="mr-2">{item.icon}</span>}
                  {item.label}
                </Link>
              ) : (
                <>
                  {item.icon && <span className="mr-2">{item.icon}</span>}
                  {item.label}
                </>
              )}
            </DropdownMenuItem>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

