/**
 * Service Detail Components - Enterprise-grade reusable service detail components
 * 
 * This module exports all service detail-related components for easy importing.
 * All components match Airbnb service detail page design exactly.
 * 
 * @example
 * ```tsx
 * import { ServiceDetailHeader } from '@/components/service-detail'
 * ```
 */

export { ServiceDetailHeader } from './ServiceDetailHeader'
export type { ServiceDetailHeaderProps } from './ServiceDetailHeader'

export { ServiceDetailHeaderClient } from './ServiceDetailHeaderClient'
export type { ServiceDetailHeaderClientProps } from './ServiceDetailHeaderClient'

export { ServicePackageSelector } from './ServicePackageSelector'
export type { ServicePackageSelectorProps } from './ServicePackageSelector'

export { PackageModal } from './PackageModal'
export type { PackageModalProps } from './PackageModal'

export { ServiceBookingCard } from './ServiceBookingCard'
export type { ServiceBookingCardProps } from './ServiceBookingCard'

export { ServiceBookingCardClient } from './ServiceBookingCardClient'
export type { ServiceBookingCardClientProps } from './ServiceBookingCardClient'

export { SelectedPackageProvider, useSelectedPackage } from './ServiceDetailPageClient'

export { ServiceCoverHeader } from './ServiceCoverHeader'
export type { ServiceCoverHeaderProps } from './ServiceCoverHeader'

