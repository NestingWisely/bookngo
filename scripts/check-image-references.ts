/**
 * Check if services are using old image URLs vs new image_id references
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkImageReferences() {
  const supabase = createAdminClient()
  
  console.log('🔍 Checking image reference patterns...\n')
  
  // Check services
  const { data: services } = await supabase
    .from('services')
    .select('id, image_id, image')
    .limit(10)
  
  console.log('📊 Sample Services (first 10):')
  let withImageId = 0
  let withImageUrl = 0
  let withBoth = 0
  let withNeither = 0
  
  if (services) {
    for (const service of services) {
      const hasImageId = !!service.image_id
      const hasImageUrl = !!service.image
      
      if (hasImageId && hasImageUrl) withBoth++
      else if (hasImageId) withImageId++
      else if (hasImageUrl) withImageUrl++
      else withNeither++
    }
  }
  
  console.log(`   Services with image_id only: ${withImageId}`)
  console.log(`   Services with image URL only: ${withImageUrl}`)
  console.log(`   Services with both: ${withBoth}`)
  console.log(`   Services with neither: ${withNeither}`)
  
  // Check all services
  const { count: totalWithImageId } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .not('image_id', 'is', null)
  
  const { count: totalWithImageUrl } = await supabase
    .from('services')
    .select('*', { count: 'exact', head: true })
    .not('image', 'is', null)
  
  console.log(`\n📊 All Services:`)
  console.log(`   Total with image_id: ${totalWithImageId || 0}`)
  console.log(`   Total with image URL: ${totalWithImageUrl || 0}`)
  
  // Check hosts
  const { count: hostsWithAvatarId } = await supabase
    .from('hosts')
    .select('*', { count: 'exact', head: true })
    .not('avatar_image_id', 'is', null)
  
  const { count: hostsWithAvatarUrl } = await supabase
    .from('hosts')
    .select('*', { count: 'exact', head: true })
    .not('avatar', 'is', null)
  
  console.log(`\n👤 All Hosts:`)
  console.log(`   Total with avatar_image_id: ${hostsWithAvatarId || 0}`)
  console.log(`   Total with avatar URL: ${hostsWithAvatarUrl || 0}`)
  
  console.log('\n💡 Analysis:')
  if ((totalWithImageId || 0) < 100) {
    console.log('   ⚠️  Most services are using old image URL format')
    console.log('   💡 Recommendation: Run seed-enterprise to populate image_id references')
  } else {
    console.log('   ✅ Most services are using new image_id format')
  }
}

checkImageReferences()

