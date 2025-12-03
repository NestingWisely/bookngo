import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { Qualifications } from '@/components/Qualifications'
import { Portfolio } from '@/components/Portfolio'
import { UserServicesClient } from './UserServicesClient'
import { UserProfileHeader } from '@/components/user-profile/UserProfileHeader'
import { UserStatsCard } from '@/components/user-profile/UserStatsCard'
import { UserRatingBreakdown } from '@/components/user-profile/UserRatingBreakdown'
import { ServiceCategoryBreakdown } from '@/components/user-profile/ServiceCategoryBreakdown'
import { UserContactCard } from '@/components/user-profile/UserContactCard'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { type NavigationItem } from '@/types'
import { getUser } from '@/lib/supabase/crud'
import { getProfileByUserId } from '@/lib/supabase/crud'
import { getQualifications } from '@/lib/supabase/queries'
import { getServicesPaginated, getCategories, getUserServiceReviews } from '@/lib/supabase/queries'
import {
  calculateRatingBreakdown,
  calculateCategoryBreakdown,
  calculateResponseTime,
  calculateResponseRate,
  getUserVerifications,
} from '@/lib/utils/user-profile'

interface UserProfilePageProps {
  params: Promise<{
    id: string
  }>
  searchParams: Promise<{
    page?: string
    limit?: string
  }>
}

const navigationItems: NavigationItem[] = [
  { label: 'Homes', href: '/', active: false },
  { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
  { label: 'Services', href: '/services', badge: 'NEW', active: true },
]

export default async function UserProfilePage({
  params,
  searchParams,
}: UserProfilePageProps) {
  const { id } = await params
  const searchParamsResolved = await searchParams
  const page = parseInt(searchParamsResolved.page || '1')
  const limit = parseInt(searchParamsResolved.limit || '12')

  // Fetch user data
  const user = await getUser(id)
  
  if (!user) {
    console.error(`[UserProfilePage] User not found: ${id}`)
  }
  
  // Fetch profile for the user
  const profile = user ? await getProfileByUserId(id) : null
  
  if (user && !profile) {
    console.warn(`[UserProfilePage] User ${id} exists but profile not found. This might indicate a database issue.`)
  }
  
  // Ensure user has avatar_url from profile if available
  if (user && profile?.avatar_image?.url && !user.avatar_url) {
    user.avatar_url = profile.avatar_image.url
  }
  
  const qualifications = user ? await getQualifications(id) : []
  
  // Fetch all categories for breakdown
  const allCategories = await getCategories()
  
  // Fetch user's services with pagination (for display)
  const servicesResult = user
    ? await getServicesPaginated({
        userId: id,
        page,
        limit,
      })
    : { services: [], total: 0, page: 1, limit: 12, totalPages: 0 }

  // Fetch ALL user's services (for statistics - no pagination)
  const allUserServices = user
    ? await getServicesPaginated({
        userId: id,
        page: 1,
        limit: 10000, // Get all services for stats
      })
    : { services: [], total: 0, page: 1, limit: 12, totalPages: 0 }

  // Fetch all reviews for user's services
  const allUserServicesReviews = user
    ? await getUserServiceReviews(id)
    : []

  if (!user) {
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
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-semibold text-foreground mb-2">
              User not found
            </h1>
            <p className="text-muted-foreground">
              The user profile you're looking for doesn't exist.
            </p>
          </div>
        </div>
        <Footer showBrand={true} />
      </main>
    )
  }

  const userName = `${user.first_name} ${user.last_name}`.trim()
  const averageRating =
    allUserServicesReviews.length > 0
      ? allUserServicesReviews.reduce((sum, r) => sum + r.rating, 0) /
        allUserServicesReviews.length
      : null

  // Calculate rating breakdown
  const ratingBreakdown = calculateRatingBreakdown(allUserServicesReviews)

  // Calculate category breakdown
  const categoryBreakdown = calculateCategoryBreakdown(
    allUserServices.services,
    allCategories
  )

  // Calculate enterprise metrics from real database data
  const responseTime = await calculateResponseTime(id)
  const responseRate = await calculateResponseRate(id)
  
  // Get verification badges from database
  const dbVerifications = await getUserVerifications(id)
  const verificationBadges: Array<'identity' | 'background-check' | 'vetted' | 'professional' | 'email' | 'phone' | 'insurance' | 'licensed'> = dbVerifications

  // Collect all portfolio images from user's services
  const portfolioImages: string[] = []
  allUserServices.services.forEach((service) => {
    if (service.portfolio_images) {
      service.portfolio_images.forEach((img) => {
        if (img.url && !portfolioImages.includes(img.url)) {
          portfolioImages.push(img.url)
        }
      })
    }
  })

  // Calculate stats for UserStatsCard (using icon names as strings for Server->Client compatibility)
  const stats = [
    {
      label: 'Total Services',
      value: allUserServices.total,
      icon: 'award' as const,
      description: 'Active service listings',
    },
    {
      label: 'Total Reviews',
      value: allUserServicesReviews.length,
      icon: 'star' as const,
      description: 'Customer reviews received',
    },
    {
      label: 'Response Rate',
      value: `${responseRate}%`,
      icon: 'message-square' as const,
      description: 'Messages responded to',
    },
    {
      label: 'Avg Response Time',
      value: responseTime,
      icon: 'clock' as const,
      description: 'Time to respond to messages',
    },
  ]

  if (averageRating) {
    stats.push({
      label: 'Average Rating',
      value: averageRating,
      icon: 'star' as const,
      description: 'Out of 5 stars',
    })
  }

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

      <div className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
          {/* Enterprise-Grade User Profile Header */}
          <div className="mb-8">
            <UserProfileHeader
              user={user}
              profile={profile}
              averageRating={averageRating || undefined}
              totalReviews={allUserServicesReviews.length}
              verificationBadges={verificationBadges}
              joinedDate={user.created_at}
              responseTime={responseTime}
              responseRate={responseRate}
              location={profile?.location}
              showStats={true}
            />
          </div>

          <Separator className="my-8" />

          {/* Enterprise Stats Card */}
          <div className="mb-8">
            <UserStatsCard
              title="Performance Metrics"
              stats={stats}
              columns={(stats.length > 4 ? 4 : stats.length) as 2 | 3 | 4 | undefined}
              variant="detailed"
            />
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 mb-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="services">
                Services ({allUserServices.total})
              </TabsTrigger>
              <TabsTrigger value="reviews">
                Reviews ({allUserServicesReviews.length})
              </TabsTrigger>
              <TabsTrigger value="about">About</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-8">
              {/* Rating Breakdown */}
              {allUserServicesReviews.length > 0 && averageRating && (
                <UserRatingBreakdown
                  averageRating={averageRating}
                  totalReviews={allUserServicesReviews.length}
                  breakdown={ratingBreakdown}
                />
              )}

              {/* Category Breakdown */}
              {categoryBreakdown.length > 0 && (
                <ServiceCategoryBreakdown
                  categories={categoryBreakdown}
                  totalServices={allUserServices.total}
                  showRatings={true}
                />
              )}

              {/* Qualifications */}
              {qualifications.length > 0 && (
                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-6">
                    Qualifications & Certifications
                  </h2>
                  <Qualifications
                    user={user}
                    qualifications={qualifications}
                  />
                </div>
              )}

              {/* Portfolio */}
              {portfolioImages.length > 0 && (
                <div>
                  <h2 className="text-2xl font-semibold text-foreground mb-6">
                    Portfolio
                  </h2>
                  <Portfolio images={portfolioImages} />
                </div>
              )}
            </TabsContent>

            {/* Services Tab */}
            <TabsContent value="services" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-foreground">
                    {userName}'s Services
                  </h2>
                  {allUserServices.total > 0 && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {allUserServices.total} {allUserServices.total === 1 ? 'service' : 'services'} available
                    </p>
                  )}
                </div>
              </div>

              <UserServicesClient
                userId={id}
                initialServices={servicesResult.services}
                initialPagination={{
                  page: servicesResult.page,
                  limit: servicesResult.limit,
                  total: servicesResult.total,
                  totalPages: servicesResult.totalPages,
                }}
              />
            </TabsContent>

            {/* Reviews Tab */}
            <TabsContent value="reviews" className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-foreground mb-2">
                  Customer Reviews
                </h2>
                {allUserServicesReviews.length > 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {allUserServicesReviews.length} {allUserServicesReviews.length === 1 ? 'review' : 'reviews'} from customers
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No reviews yet
                  </p>
                )}
              </div>

              {allUserServicesReviews.length > 0 && averageRating && (
                <>
                  <UserRatingBreakdown
                    averageRating={averageRating}
                    totalReviews={allUserServicesReviews.length}
                    breakdown={ratingBreakdown}
                  />
                  <div className="text-sm text-muted-foreground">
                    <p>
                      Reviews are displayed on individual service pages. Visit a service to see detailed customer feedback.
                    </p>
                  </div>
                </>
              )}
            </TabsContent>

            {/* About Tab */}
            <TabsContent value="about" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Contact Information */}
                <UserContactCard
                  profile={profile ?? undefined}
                  user={user}
                  showEmail={false}
                  showPhone={false}
                />

                {/* Additional Info */}
                <div className="space-y-4">
                  {user.created_at && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2">
                        Member Since
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {new Date(user.created_at).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  )}

                  {qualifications.length > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2">
                        Professional Qualifications
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {qualifications.length} {qualifications.length === 1 ? 'qualification' : 'qualifications'} verified
                      </p>
                    </div>
                  )}

                  {allUserServices.total > 0 && (
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2">
                        Service Provider
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        Active service provider with {allUserServices.total} {allUserServices.total === 1 ? 'listing' : 'listings'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

