import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ServiceCoverHeader } from '@/components/service-detail'
import { BookingPageClient } from './BookingPageClient'
import { getService } from '@/lib/supabase/queries'
import { getServicePackages } from '@/lib/supabase/queries'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Calendar, Clock, MapPin, User, CreditCard } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'

interface BookingPageProps {
  searchParams: Promise<{
    serviceId?: string
    packageId?: string
    date?: string
  }>
}

export default async function BookingPage({ searchParams }: BookingPageProps) {
  const params = await searchParams
  const { serviceId, packageId, date } = params

  // Redirect if required params are missing
  if (!serviceId || !packageId) {
    redirect('/')
  }

  // Fetch service and packages
  const service = await getService(serviceId)
  if (!service) {
    redirect('/')
  }

  const packages = await getServicePackages(serviceId)
  const selectedPackage = packages.find((pkg) => pkg.id === packageId)

  if (!selectedPackage) {
    redirect(`/services/${serviceId}`)
  }

  const bookingDate = date ? new Date(date) : null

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

      <div className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          {/* Back Link */}
          <Link
            href={`/services/${serviceId}`}
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            ← Back to service details
          </Link>

          {/* Page Title */}
          <h1 className="text-3xl font-semibold text-foreground mb-8">
            Complete your booking
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Cover Image, User Info, Title, and Booking Summary */}
            <div className="lg:col-span-2 space-y-6">
              {/* Service Cover Header - Reusable component */}
              <ServiceCoverHeader
                service={service}
                host={service.host}
                showUserInfo={true}
                avatarSize="md"
                clickable={true}
              />

              {/* Service Summary Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-xl">Booking Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">

                  {/* Package Info - Using reusable ServicePackage component with modal */}
                  <BookingPageClient
                    service={service}
                    packages={packages}
                    selectedPackage={selectedPackage}
                    host={service.host}
                  />

                  <Separator />

                  {/* Booking Date */}
                  {bookingDate && (
                    <div>
                      <h3 className="text-base font-semibold text-foreground mb-3">
                        Booking Date
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {bookingDate.toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </span>
                      </div>
                    </div>
                  )}

                  <Separator />

                  {/* Price Breakdown */}
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      Price Breakdown
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          {selectedPackage.name}
                        </span>
                        <span className="text-foreground">
                          ${selectedPackage.price}
                        </span>
                      </div>
                      <Separator />
                      <div className="flex items-center justify-between text-base font-semibold">
                        <span className="text-foreground">Total</span>
                        <span className="text-foreground">
                          ${selectedPackage.price} / {selectedPackage.priceUnit}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Cancellation Policy */}
              {service.cancellationPolicy && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Cancellation Policy</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-foreground">
                      {service.cancellationPolicy.type === 'free' && 'Free cancellation'}
                      {service.cancellationPolicy.type === 'moderate' && 'Moderate cancellation'}
                      {service.cancellationPolicy.type === 'strict' && 'Strict cancellation'}
                      {service.cancellationPolicy.daysBefore && (
                        <> · Up to {service.cancellationPolicy.daysBefore} day{service.cancellationPolicy.daysBefore !== 1 ? 's' : ''} before start time</>
                      )}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column - Payment/Booking Actions */}
            <div className="lg:col-span-1">
              <Card className="lg:sticky lg:top-[80px]">
                <CardHeader>
                  <CardTitle className="text-xl">Complete Booking</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="text-foreground">${selectedPackage.price}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Service fee</span>
                      <span className="text-foreground">$0</span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between text-base font-semibold">
                      <span className="text-foreground">Total</span>
                      <span className="text-foreground">
                        ${selectedPackage.price}
                      </span>
                    </div>
                  </div>

                  <Button
                    className="w-full h-12 rounded-lg font-semibold text-base"
                    size="lg"
                  >
                    <CreditCard className="mr-2 h-5 w-5" />
                    Reserve now
                  </Button>

                  <p className="text-xs text-center text-muted-foreground">
                    You won't be charged yet
                  </p>

                  <Separator />

                  <div className="space-y-2 text-sm">
                    <p className="text-muted-foreground">
                      By selecting the button above, you agree to our Terms of Service and
                      Cancellation Policy.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

