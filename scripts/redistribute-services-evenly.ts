import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function redistributeServices() {
  const supabase = createAdminClient()

  console.log('='.repeat(70))
  console.log('🔄 REDISTRIBUTING SERVICES EVENLY ACROSS CATEGORIES\n')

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
    .order('id', { ascending: true })

  if (servicesError) {
    console.error('❌ Error fetching services:', servicesError)
    process.exit(1)
  }

  if (!services || services.length === 0) {
    console.log('⚠️  No services found')
    process.exit(0)
  }

  console.log(`Found ${services.length} total services\n`)

  // Calculate target distribution
  const totalServices = services.length
  const targetPerCategory = Math.floor(totalServices / categories.length)
  const remainder = totalServices % categories.length

  console.log(`Target: ${targetPerCategory} services per category`)
  if (remainder > 0) {
    console.log(`Remainder: ${remainder} services will be distributed to first ${remainder} categories`)
  }
  console.log('')

  // Create distribution plan
  const distribution: Array<{ categoryId: string; categoryName: string; targetCount: number; serviceIds: string[] }> = []
  
  categories.forEach((category, index) => {
    const targetCount = targetPerCategory + (index < remainder ? 1 : 0)
    distribution.push({
      categoryId: category.id,
      categoryName: category.name,
      targetCount,
      serviceIds: []
    })
  })

  // Distribute services round-robin style
  let serviceIndex = 0
  for (let round = 0; round < Math.max(...distribution.map(d => d.targetCount)); round++) {
    for (let catIndex = 0; catIndex < distribution.length; catIndex++) {
      if (serviceIndex >= services.length) break
      if (distribution[catIndex].serviceIds.length < distribution[catIndex].targetCount) {
        distribution[catIndex].serviceIds.push(services[serviceIndex].id)
        serviceIndex++
      }
    }
    if (serviceIndex >= services.length) break
  }

  console.log('📋 Distribution Plan:\n')
  distribution.forEach(d => {
    console.log(`  ${d.categoryName.padEnd(25)} | ${d.serviceIds.length.toString().padStart(4)} services`)
  })

  console.log('\n' + '='.repeat(70))
  console.log('🔄 Updating services...\n')

  // Update services in batches
  const BATCH_SIZE = 50
  let updated = 0
  let errors = 0

  for (const dist of distribution) {
    if (dist.serviceIds.length === 0) continue

    // Process in batches
    for (let i = 0; i < dist.serviceIds.length; i += BATCH_SIZE) {
      const batch = dist.serviceIds.slice(i, i + BATCH_SIZE)
      
      const updates = batch.map(serviceId => 
        supabase
          .from('services')
          .update({ category_id: dist.categoryId })
          .eq('id', serviceId)
      )

      const results = await Promise.all(updates)
      
      results.forEach((result, idx) => {
        if (result.error) {
          console.error(`  ❌ Error updating service ${batch[idx]}:`, result.error.message)
          errors++
        } else {
          updated++
        }
      })
    }

    console.log(`  ✅ ${dist.categoryName}: Updated ${dist.serviceIds.length} services`)
  }

  console.log('\n' + '='.repeat(70))
  console.log('✅ Redistribution Complete!\n')
  console.log(`  Updated: ${updated} services`)
  if (errors > 0) {
    console.log(`  Errors: ${errors} services`)
  }

  // Verify the new distribution
  console.log('\n' + '='.repeat(70))
  console.log('🔍 Verifying new distribution...\n')

  const { data: verifyCategories } = await supabase
    .from('categories')
    .select('id, name')
    .order('name', { ascending: true })

  const { data: verifyServices } = await supabase
    .from('services')
    .select('id, category_id')

  const verifyCounts = new Map<string, number>()
  verifyCategories?.forEach(cat => {
    verifyCounts.set(cat.id, 0)
  })

  verifyServices?.forEach(service => {
    if (service.category_id) {
      const current = verifyCounts.get(service.category_id) || 0
      verifyCounts.set(service.category_id, current + 1)
    }
  })

  console.log('📊 Final Distribution:\n')
  verifyCategories?.forEach(cat => {
    const count = verifyCounts.get(cat.id) || 0
    console.log(`  ${cat.name.padEnd(25)} | ${count.toString().padStart(4)} services`)
  })

  const unassigned = verifyServices?.filter(s => !s.category_id).length || 0
  if (unassigned > 0) {
    console.log(`\n  ${'Unassigned'.padEnd(25)} | ${unassigned.toString().padStart(4)} services`)
  }

  console.log('\n' + '='.repeat(70))
  console.log('✅ Redistribution verified!\n')
}

redistributeServices().catch(console.error)

