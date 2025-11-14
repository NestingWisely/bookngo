'use client'

import { ServiceDetailHeader } from './ServiceDetailHeader'
import { type Service, type Host } from '@/types'

export interface ServiceDetailHeaderClientProps {
  service: Service
  host?: Host
  isSaved?: boolean
  onShare?: () => void
  onSave?: () => void
  className?: string
}

/**
 * Client wrapper for ServiceDetailHeader to handle browser APIs
 */
export function ServiceDetailHeaderClient({
  service,
  host,
  isSaved,
  onShare,
  onSave,
  className,
}: ServiceDetailHeaderClientProps) {
  const handleShare = async () => {
    if (onShare) {
      onShare()
      return
    }

    // Default share implementation
    if (typeof window !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: service.title,
          text: service.description || service.fullDescription,
          url: window.location.href,
        })
      } catch (err) {
        // User cancelled or error occurred
        console.error('Share failed:', err)
      }
    } else if (typeof window !== 'undefined') {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(window.location.href)
        // You could show a toast notification here
      } catch (err) {
        console.error('Copy to clipboard failed:', err)
      }
    }
  }

  return (
    <ServiceDetailHeader
      service={service}
      host={host}
      isSaved={isSaved}
      onShare={handleShare}
      onSave={onSave}
      className={className}
    />
  )
}

