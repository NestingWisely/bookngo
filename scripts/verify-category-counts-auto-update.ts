import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function verifyAutoUpdate() {
  const supabase = createAdminClient()

  console.log('🔍 Verifying category count auto-update functionality...\n')
  console.log('='.repeat(70))

  // Get initial counts
  const { data: initialCategories } = await supabase
    .from('categories')
    .select('id, name, count')
    .order('name')
    .limit(3)

  console.log('📊 Initial Category Counts:')
  initialCategories?.forEach(cat => {
    console.log(`   ${cat.name}: ${cat.count || 0} services`)
  })

  // Get a service to test with
  const { data: testService } = await supabase
    .from('services')
    .select('id, title, category_id')
    .not('category_id', 'is', null)
    .limit(1)
    .single()

  if (!testService) {
    console.log('\n⚠️  No services found to test with')
    return
  }

  console.log(`\n🧪 Testing with service: ${testService.title}`)
  console.log(`   Current category_id: ${testService.category_id}`)

  // Get a different category
  const { data: otherCategory } = await supabase
    .from('categories')
    .select('id, name')
    .neq('id', testService.category_id)
    .limit(1)
    .single()

  if (!otherCategory) {
    console.log('\n⚠️  No other category found to test with')
    return
  }

  console.log(`\n🔄 Moving service to category: ${otherCategory.name}`)

  // Update the service's category
  const { error: updateError } = await supabase
    .from('services')
    .update({ category_id: otherCategory.id })
    .eq('id', testService.id)

  if (updateError) {
    console.error('❌ Error updating service:', updateError)
    return
  }

  // Wait a moment for trigger to execute
  await new Promise(resolve => setTimeout(resolve, 500))

  // Check updated counts
  const { data: updatedCategories } = await supabase
    .from('categories')
    .select('id, name, count')
    .in('id', [testService.category_id, otherCategory.id])
    .order('name')

  console.log('\n📊 Updated Category Counts:')
  updatedCategories?.forEach(cat => {
    const isOldCategory = cat.id === testService.category_id
    const isNewCategory = cat.id === otherCategory.id
    const change = isOldCategory ? '↓' : isNewCategory ? '↑' : ''
    console.log(`   ${cat.name}: ${cat.count || 0} services ${change}`)
  })

  // Restore original category
  console.log(`\n🔄 Restoring service to original category...`)
  await supabase
    .from('services')
    .update({ category_id: testService.category_id })
    .eq('id', testService.id)

  await new Promise(resolve => setTimeout(resolve, 500))

  const { data: restoredCategories } = await supabase
    .from('categories')
    .select('id, name, count')
    .in('id', [testService.category_id, otherCategory.id])
    .order('name')

  console.log('\n📊 Restored Category Counts:')
  restoredCategories?.forEach(cat => {
    console.log(`   ${cat.name}: ${cat.count || 0} services`)
  })

  console.log('\n' + '='.repeat(70))
  console.log('✅ Auto-update verification complete!')
  console.log('='.repeat(70))
}

verifyAutoUpdate().catch(console.error)

