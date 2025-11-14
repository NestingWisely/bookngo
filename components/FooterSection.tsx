'use client'

import Link from 'next/link'
import { type FooterSection as FooterSectionType } from '@/types'
import { cn } from '@/lib/utils'

interface FooterSectionProps {
  section: FooterSectionType
  className?: string
}

export function FooterSection({ section, className }: FooterSectionProps) {
  return (
    <div className={className}>
      <h3 className="text-sm font-semibold text-foreground mb-4">{section.title}</h3>
      <ul className="space-y-3">
        {section.links.map((link, index) => (
          <li key={index}>
            <Link
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className="text-sm text-foreground hover:underline transition-colors"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

