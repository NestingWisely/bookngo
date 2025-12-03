import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkServiceDistribution() {
  const supabase = createAdminClient()

  console.log('='.repeat(70))
  console.log('📊 CHECKING SERVICE DISTRIBUTION ACROSS CATEGORIES\n')

  // Get all categories
  const { data: categories, error: categoriesError } = await supabase
    .from('categories')
    .select('id, name, slug')
    .order('name', { ascending: true })

  if (categoriesError) {
    console.error('❌ Error fetching categories:', categoriesError)
    process.exit(1)
  }

  if (!categories || categories.length === 0) {
    console.log('⚠️  No categories found')
    process.exit(0)
  }

  console.log(`Found ${categories.length} categories\n`)

  // Get all services
  const { data: services, error: servicesError } = await supabase
    .from('services')
    .select('id, title, category_id')

  if (servicesError) {
    console.error('❌ Error fetching services:', servicesError)
    process.exit(1)
  }

  if (!services || services.length === 0) {
    console.log('⚠️  No services found')
    process.exit(0)
  }

  console.log(`Found ${services.length} total services\n`)

  // Count services per category
  const categoryCounts = new Map<string, { name: string; count: number; services: string[] }>()
  
  // Initialize all categories with 0
  categories.forEach(cat => {
    categoryCounts.set(cat.id, { name: cat.name, count: 0, services: [] })
  })

  // Count services with category_id
  let servicesWithCategory = 0
  let servicesWithoutCategory = 0

  services.forEach(service => {
    if (service.category_id) {
      const cat = categoryCounts.get(service.category_id)
      if (cat) {
        cat.count++
        cat.services.push(service.id)
        servicesWithCategory++
      } else {
        servicesWithoutCategory++
      }
    } else {
      servicesWithoutCategory++
    }
  })

  console.log('📋 Current Distribution:\n')
  const counts: Array<{ name: string; count: number }> = []
  categoryCounts.forEach((value, key) => {
    console.log(`  ${value.name.padEnd(25)} | ${value.count.toString().padStart(4)} services`)
    counts.push({ name: value.name, count: value.count })
  })

  console.log(`\n  ${'Unassigned'.padEnd(25)} | ${servicesWithoutCategory.toString().padStart(4)} services`)

  const totalServices = services.length
  const targetPerCategory = Math.floor(totalServices / categories.length)
  const remainder = totalServices % categories.length

  console.log('\n' + '='.repeat(70))
  console.log('📐 Target Distribution:\n')
  console.log(`  Total services: ${totalServices}`)
  console.log(`  Number of categories: ${categories.length}`)
  console.log(`  Target per category: ${targetPerCategory}`)
  console.log(`  Remainder: ${remainder} (will be distributed to first ${remainder} categories)`)
  console.log('='.repeat(70))

  return {
    categories,
    services,
    categoryCounts,
    servicesWithoutCategory,
    targetPerCategory,
    remainder
  }
}

checkServiceDistribution().catch(console.error)

