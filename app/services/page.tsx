import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { ServicesClient } from './ServicesClient'
import { type NavigationItem } from '@/types'
import { getServicesPaginated, getCategories } from '@/lib/supabase/queries'

interface ServicesPageProps {
  searchParams: Promise<{ 
    category?: string
    page?: string
    limit?: string
    search?: string
  }>
}

const navigationItems: NavigationItem[] = [
  { label: 'Homes', href: '/', active: false },
  { label: 'Experiences', href: '/experiences', badge: 'NEW', active: false },
  { label: 'Services', href: '/services', badge: 'NEW', active: true },
]

export default async function ServicesPage({ searchParams }: ServicesPageProps) {
  const params = await searchParams
  const categorySlug = params.category
  const page = parseInt(params.page || '1')
  const limit = parseInt(params.limit || '12')
  const search = params.search || ''

  // Fetch categories
  const categories = await getCategories()
  const selectedCategory = categorySlug 
    ? categories.find(c => c.slug === categorySlug)
    : null

  // Resolve category_id from slug if needed
  let categoryId: string | undefined = undefined
  if (categorySlug && selectedCategory) {
    categoryId = selectedCategory.id
  }

  // Fetch paginated services
  const result = await getServicesPaginated({
    categoryId,
    page,
    limit,
    search: search.trim() !== '' ? search : undefined,
  })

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

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {selectedCategory ? `${selectedCategory.name} Services` : 'All Services'}
          </h1>
          {result.total > 0 && (
            <p className="text-muted-foreground">
              {result.total} {result.total === 1 ? 'service' : 'services'} available
            </p>
          )}
        </div>

        {/* Services Client Component */}
        <ServicesClient
          initialServices={result.services}
          initialPagination={{
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
          }}
          categories={categories}
          selectedCategorySlug={categorySlug}
        />
      </div>

      <Footer showBrand={true} />
    </main>
  )
}

