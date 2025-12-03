import { Header } from '@/components/Header'
import { CategoryCarousel } from '@/components/CategoryCarousel'
import { ServiceCarousel } from '@/components/ServiceCarousel'
import { Footer } from '@/components/Footer'
import { type Category, type Service, type NavigationItem } from '@/types'
import { getCategories, getServices, getServiceCountsByCategory } from '@/lib/supabase/queries'

// Force dynamic rendering since we use cookies for Supabase client
export const dynamic = 'force-dynamic'

// Navigation items for header
const navigationItems: NavigationItem[] = [
  { label: 'Homes', href: '/', active: false },
  { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
  { label: 'Services', href: '/services', badge: 'NEW', active: true },
]

export default async function Home() {
  // Fetch categories and service counts from Supabase
  const categories = await getCategories()
  const serviceCounts = await getServiceCountsByCategory()
  const allServices = await getServices()

  // Group services by category
  const servicesByCategory: Record<string, Service[]> = {}
  allServices.forEach((service) => {
    const categoryId = service.category_id || 'uncategorized'
    if (!servicesByCategory[categoryId]) {
      servicesByCategory[categoryId] = []
    }
    servicesByCategory[categoryId].push(service)
  })

  // Update categories with actual service counts from database
  const categoriesWithCounts = categories.map((category) => ({
    ...category,
    count: serviceCounts[category.id] || 0,
  }))

  // Get photography category services
  const photographyCategory = categories.find((c) => c.slug === 'photography')
  const photographyServices = photographyCategory
    ? servicesByCategory[photographyCategory.id] || []
    : []

  // Get chefs category services
  const chefsCategory = categories.find((c) => c.slug === 'chefs')
  const chefServices = chefsCategory
    ? servicesByCategory[chefsCategory.id] || []
    : []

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

      {/* Category Carousel */}
      <CategoryCarousel
        title="Services in"
        categories={categoriesWithCounts}
        location="Baltimore"
        showHeader={true}
        showCount={true}
      />

      {/* Photography Services */}
      {photographyServices.length > 0 && (
        <ServiceCarousel
          title="Photography"
          services={photographyServices}
          viewAllHref="/services?category=photography"
          showWishlist={true}
          showRating={true}
          showHeader={true}
        />
      )}

      {/* Chef Services */}
      {chefServices.length > 0 && (
        <ServiceCarousel
          title="Chefs"
          services={chefServices}
          viewAllHref="/services?category=chefs"
          showWishlist={true}
          showRating={true}
          showHeader={true}
        />
      )}

      {/* Other category services */}
      {categories
        .filter((cat) => cat.slug !== 'photography' && cat.slug !== 'chefs')
        .map((category) => {
          const categoryServices = servicesByCategory[category.id] || []
          if (categoryServices.length === 0) return null

          return (
            <ServiceCarousel
              key={category.id}
              title={category.name}
              services={categoryServices}
              viewAllHref={`/services?category=${category.slug}`}
              showWishlist={true}
              showRating={true}
              showHeader={true}
            />
          )
        })}

      <Footer showBrand={true} />
    </main>
  )
}
