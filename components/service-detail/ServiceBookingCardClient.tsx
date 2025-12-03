'use client'

import { ServiceBookingCard } from './ServiceBookingCard'
import { useSelectedPackage } from './ServiceDetailPageClient'
import { type Service, type User } from '@/types'

export interface ServiceBookingCardClientProps {
  service: Service
  user?: User
}

export function ServiceBookingCardClient({
  service,
  user,
}: ServiceBookingCardClientProps) {
  const { selectedPackage } = useSelectedPackage()

  return (
    <ServiceBookingCard
      service={service}
      selectedPackage={selectedPackage}
    />
  )
}

