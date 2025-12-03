'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Search } from 'lucide-react'
import { type HeaderProps } from '@/types'
import { Button } from '@/components/ui/button'
import { NavigationTabs } from '@/components/NavigationTabs'
import { SearchBar } from '@/components/SearchBar'
import { UserMenu } from '@/components/UserMenu'
import { ThemeToggle } from '@/components/ThemeToggle'
import { cn } from '@/lib/utils'

const defaultBrand = {
  name: 'bookNgo',
  href: '/',
  logoColor: 'hsl(var(--brand-primary))',
  textColor: 'hsl(var(--brand-primary))',
  logo: (
    <Image
      src="/bookngo-logo.png"
      alt="bookNgo"
      width={120}
      height={40}
      className="h-4 w-auto"
      priority
      quality={100}
      unoptimized={false}
    />
  ),
}

export function Header({
  brand = defaultBrand,
  navigationItems = [],
  searchConfig,
  userMenuItems = [],
  actions = [],
  showThemeToggle = true,
  showUserMenu = true,
  showSearch = true,
  className,
  sticky = true,
}: HeaderProps) {
  const defaultNavigationItems = navigationItems.length
    ? navigationItems
    : [
        { label: 'Homes', href: '/', active: false },
        { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
        { label: 'Services', href: '/services', badge: 'NEW', active: true },
      ]

  const defaultUserMenuItems = userMenuItems.length
    ? userMenuItems
    : [
        { label: 'Sign up', href: '/signup' },
        { label: 'Log in', href: '/login' },
        { label: 'Help', href: '/help', separator: true },
      ]

  const logoContent = brand.logo || (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-lg"
      style={{ backgroundColor: brand.logoColor }}
    >
      <span className="text-xl font-bold text-white">b</span>
    </div>
  )

  return (
    <header
      className={cn(
        'w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60',
        sticky && 'sticky top-0 z-50',
        className
      )}
    >
      <div className="mx-auto flex h-20 items-center justify-between px-4 sm:px-6 lg:px-8 max-w-[1760px]">
        {/* Logo */}
        <Link href={brand.href} className="flex items-center">
          {logoContent}
        </Link>

        {/* Search Bar with Tabs - Desktop */}
        {showSearch && searchConfig && (
          <div className="hidden lg:flex flex-1 max-w-[850px] mx-8">
            <div className="flex-1 border border-border rounded-full shadow-sm hover:shadow-md transition-shadow overflow-hidden bg-background">
              <div className="flex items-center h-14">
                {/* Navigation Tabs */}
                {defaultNavigationItems.length > 0 && (
                  <NavigationTabs items={defaultNavigationItems} />
                )}

                {/* Search Bar - Inline variant */}
                <SearchBar config={searchConfig} variant="inline" />
              </div>
            </div>
          </div>
        )}

        {/* Mobile Search Toggle */}
        {showSearch && searchConfig && (
          <div className="lg:hidden flex-1 flex justify-center">
            <Button
              variant="ghost"
              className="flex items-center space-x-2 rounded-full border border-border px-4 py-2 hover:shadow-md transition-shadow max-w-[300px] w-full justify-start bg-background"
            >
              <Search className="h-4 w-4 text-primary" />
              <div className="flex flex-col items-start flex-1 min-w-0">
                <div className="text-xs font-semibold text-foreground">Where to?</div>
                <div className="text-xs text-muted-foreground truncate w-full">
                  {searchConfig.mobilePlaceholder || 'Anywhere · Any week · Add guests'}
                </div>
              </div>
            </Button>
          </div>
        )}

        {/* Right side - Actions, Theme Toggle, User Menu */}
        <div className="flex items-center space-x-2">
          {/* Custom Actions */}
          {actions.map((action, index) => (
            <div key={index}>{action}</div>
          ))}

          {/* Theme Toggle */}
          {showThemeToggle && <ThemeToggle />}

          {/* User Menu */}
          {showUserMenu && <UserMenu items={userMenuItems.length > 0 ? userMenuItems : undefined} />}
        </div>
      </div>
    </header>
  )
}
