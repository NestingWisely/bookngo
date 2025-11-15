import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ServiceDetailHeaderClient } from '@/components/service-detail/ServiceDetailHeaderClient'
import { ServicePackageSelector } from '@/components/service-detail'
import { Qualifications } from '@/components/Qualifications'
import { Portfolio } from '@/components/Portfolio'
import { ReviewsClient } from '@/components/reviews'
import { Location } from '@/components/Location'
import { ThingsToKnow } from '@/components/ThingsToKnow'
import { VettedBadge } from '@/components/VettedBadge'
import { ServiceBookingCardClient, SelectedPackageProvider } from '@/components/service-detail'
import { type Service, type Host, type NavigationItem } from '@/types'
import { getService } from '@/lib/supabase/queries'
import { getReviews } from '@/lib/supabase/queries'
import Image from 'next/image'

interface ServiceDetailsPageProps {
  params: Promise<{
    id: string
  }>
}

export default async function ServiceDetailsPage({
  params,
}: ServiceDetailsPageProps) {
  // Await params in Next.js 15+
  const { id } = await params
  // Fetch service from Supabase
  const service = await getService(id)
  // Fetch reviews for the service
  const reviews = service ? await getReviews(service.id) : []

  if (!service) {
    return (
      <main className="min-h-screen flex flex-col bg-background">
        <Header
          navigationItems={[
            { label: 'Homes', href: '/', active: false },
            { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
            { label: 'Services', href: '/services', badge: 'NEW', active: true },
          ]}
          searchConfig={{
            showSearch: true,
            mobilePlaceholder: 'Anywhere · Any week · Add guests',
          }}
          showThemeToggle={true}
          showUserMenu={true}
          showSearch={true}
        />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-foreground mb-2">
              Service not found
            </h1>
            <p className="text-muted-foreground">
              The service you're looking for doesn't exist.
            </p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  const navigationItems: NavigationItem[] = [
    { label: 'Homes', href: '/', active: false },
    { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
    { label: 'Services', href: '/services', badge: 'NEW', active: true },
  ]

  return (
    <main className="min-h-screen flex flex-col bg-background">
      <Header
        navigationItems={navigationItems}
        searchConfig={{
          showSearch: true,
          mobilePlaceholder: 'Anywhere · Any week · Add guests',
        }}
        showThemeToggle={true}
        showUserMenu={true}
        showSearch={true}
      />

      {/* Main Content */}
      <div className="flex-1">
        <SelectedPackageProvider>
          {/* Content wrapper: responsive with proper max-width and padding */}
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Two-column layout: Left (344px sticky) + Right (flexible width) with 59px gap - Matching Airbnb exactly */}
          <div className="grid grid-cols-1 lg:grid-cols-[344px_1fr] gap-0 lg:gap-[59px]">
            {/* Left Column - Cover Image + Header + Reserve Button (sticky at bottom) */}
            <div className="lg:sticky lg:top-[80px] lg:self-start lg:h-[calc(100vh-80px)] lg:flex lg:flex-col space-y-0">
              {/* Cover Image - At the very top */}
              {(service.image?.url || service.image_url) && (
                <div className="mb-0 w-full overflow-hidden rounded-lg flex-shrink-0">
                  <button
                    type="button"
                    className="w-full aspect-[16/9] relative overflow-hidden rounded-lg hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    aria-label="View service cover image"
                  >
                    <Image
                      src={service.image?.url || service.image_url || ''}
                      alt={service.image?.alt_text || service.title || 'Service cover image'}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 100vw, 344px"
                      priority
                    />
                  </button>
                </div>
              )}

              {/* Header */}
              <div className="mb-0 flex-shrink-0">
                <ServiceDetailHeaderClient
                  service={service}
                  host={service.host}
                  isSaved={service.isSaved}
                  reviews={reviews}
                />
              </div>

              {/* Booking Card - Floating and sticky at bottom */}
              <div className="mt-auto pt-6 flex-shrink-0">
                <ServiceBookingCardClient
                  service={service}
                  host={service.host}
                />
              </div>
            </div>

            {/* Right Column - All Content Sections */}
            <div className="py-8 lg:py-8 space-y-[48px]">
              {/* Service Packages - List View */}
              {service.packages && service.packages.length > 0 && (
                <div>
                  <ServicePackageSelector
                    packages={service.packages}
                    host={service.host}
                    serviceTitle={service.title}
                  />
                  <p className="mt-4 text-sm text-muted-foreground">
                    You can message {service.host?.name || 'the host'} to customize or make changes.
                  </p>
                </div>
              )}

              {/* Qualifications */}
              {service.qualifications && service.qualifications.length > 0 && (
                <Qualifications
                  host={service.host}
                  qualifications={service.qualifications}
                />
              )}

              {/* Portfolio */}
              {service.portfolio_images && service.portfolio_images.length > 0 && (
                <Portfolio
                  images={service.portfolio_images.map((img) => img.url)}
                />
              )}

              {/* Reviews */}
              {reviews.length > 0 && (
                <ReviewsClient
                  service={service}
                  reviews={reviews}
                  isServiceProvider={false}
                />
              )}

              {/* Location */}
              {service.locationInfo && (
                <Location
                  locationInfo={service.locationInfo}
                />
              )}

              {/* Things to Know */}
              <ThingsToKnow
                guestRequirements={service.guestRequirements}
                accessibility={service.accessibility}
                cancellationPolicy={service.cancellationPolicy}
              />

              {/* Vetted Badge */}
              <VettedBadge
                serviceType={service.serviceType || 'Services'}
                learnMoreLink="/help/article/3901"
              />
            </div>
          </div>
        </div>
        </SelectedPackageProvider>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

