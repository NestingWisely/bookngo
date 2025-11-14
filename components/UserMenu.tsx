'use client'

import Link from 'next/link'
import type React from 'react'
import { useEffect, useState } from 'react'
import { Menu, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type UserMenuItem } from '@/types'

interface UserMenuProps {
  items: UserMenuItem[]
  triggerIcon?: React.ReactNode
  className?: string
}

export function UserMenu({ items, triggerIcon, className }: UserMenuProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const defaultTrigger = (
    <Button
      variant="ghost"
      size="sm"
      className="flex items-center space-x-2 rounded-full border border-border px-3 py-2 hover:shadow-md transition-shadow"
    >
      <Menu className="h-4 w-4" />
      <User className="h-4 w-4" />
    </Button>
  )

  // Prevent hydration mismatch by only rendering after mount
  if (!mounted) {
    return (
      <div className={className}>
        {triggerIcon || defaultTrigger}
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild className={className}>
        {triggerIcon || defaultTrigger}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {items.map((item, index) => (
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

