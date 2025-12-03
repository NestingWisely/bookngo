'use client'

import Link from 'next/link'
import Image from 'next/image'
import { type FooterProps } from '@/types'
import { FooterSection } from '@/components/FooterSection'
import { cn } from '@/lib/utils'

const defaultBrand = {
  name: 'bookNgo',
  href: '/',
  logoColor: 'hsl(var(--brand-primary))',
  textColor: 'hsl(var(--foreground))',
  logo: (
    <Image
      src="/bookngo-logo.png"
      alt="bookNgo"
      width={120}
      height={40}
      className="h-4 w-auto"
      quality={100}
      unoptimized={false}
    />
  ),
}

const defaultSections = [
  {
    title: 'Support',
    links: [
      { label: 'Help Center', href: '/help' },
      { label: 'Safety', href: '/safety' },
      { label: 'Cancellation options', href: '/cancellation' },
      { label: 'Accessibility', href: '/accessibility' },
    ],
  },
  {
    title: 'Hosting',
    links: [
      { label: 'bookNgo your service', href: '/host' },
      { label: 'Resources for Hosts', href: '/hosting/resources' },
      { label: 'Community forum', href: '/community' },
      { label: 'Responsible hosting', href: '/hosting/responsible' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'News', href: '/news' },
      { label: 'Careers', href: '/careers' },
      { label: 'Investors', href: '/investors' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms & Conditions', href: '/terms' },
      { label: 'Cookie Policy', href: '/cookies' },
      { label: 'Sitemap', href: '/sitemap' },
    ],
  },
]

export function Footer({
  sections = defaultSections,
  brand = defaultBrand,
  copyright,
  showBrand = true,
  className,
}: FooterProps) {
  const logoContent = brand.logo || (
    <div
      className="flex h-8 w-8 items-center justify-center rounded-lg"
      style={{ backgroundColor: brand.logoColor }}
    >
      <span className="text-xl font-bold text-white">b</span>
    </div>
  )

  const currentYear = new Date().getFullYear()
  const copyrightText = copyright || `© ${currentYear} ${brand.name}, Inc. All rights reserved.`

  return (
    <footer className={cn('border-t border-border bg-muted/50 mt-16', className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12">
          {sections.map((section, index) => (
            <FooterSection key={index} section={section} />
          ))}
        </div>

        <div className="border-t border-border mt-12 pt-8 flex flex-col sm:flex-row justify-between items-center">
          {showBrand && (
            <div className="flex items-center mb-4 sm:mb-0">
              {logoContent}
            </div>
          )}
          <div className="flex flex-col sm:flex-row items-center gap-4 text-sm text-muted-foreground">
            <span>{copyrightText}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
