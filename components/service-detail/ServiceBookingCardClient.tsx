'use client'

import { ServiceBookingCard } from './ServiceBookingCard'
import { useSelectedPackage } from './ServiceDetailPageClient'
import { type Service, type Host } from '@/types'

export interface ServiceBookingCardClientProps {
  service: Service
  host?: Host
}

export function ServiceBookingCardClient({
  service,
  host,
}: ServiceBookingCardClientProps) {
  const { selectedPackage } = useSelectedPackage()

  return (
    <ServiceBookingCard
      service={service}
      selectedPackage={selectedPackage}
    />
  )
}

