import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function fixRemainingOrphanedReviews() {
  const supabase = createAdminClient()
  
  console.log('🔧 FIXING REMAINING ORPHANED REVIEWS\n')
  console.log('='.repeat(70))
  
  try {
    // Get orphaned reviews
    const { data: orphanedReviews } = await supabase
      .from('reviews')
      .select('id, author')
      .is('user_id', null)
    
    console.log(`   Found ${orphanedReviews?.length || 0} orphaned reviews`)
    
    if (!orphanedReviews || orphanedReviews.length === 0) {
      console.log('   ✅ No orphaned reviews to fix!')
      return
    }
    
    // Get first 6000 users
    const { data: first6000Users } = await supabase
      .from('users')
      .select('id')
      .order('id')
      .limit(6000)
    
    const userIds = first6000Users?.map(u => u.id) || []
    
    if (userIds.length === 0) {
      console.log('   ❌ No users found!')
      return
    }
    
    console.log(`   ✅ Found ${userIds.length.toLocaleString()} users to assign to`)
    
    // Build name map for matching
    const { data: allUsers } = await supabase
      .from('users')
      .select('id, first_name, last_name')
    
    const nameMap = new Map<string, string>()
    allUsers?.forEach(user => {
      const fullName = `${user.first_name} ${user.last_name}`.trim().toLowerCase()
      if (fullName) {
        nameMap.set(fullName, user.id)
      }
    })
    
    console.log(`   ✅ Built name map for ${nameMap.size.toLocaleString()} users\n`)
    
    // Fix each orphaned review
    let fixed = 0
    let assigned = 0
    
    for (const review of orphanedReviews) {
      let userId: string | null = null
      
      // Try to match by author name
      if (review.author) {
        const authorName = review.author.trim().toLowerCase()
        userId = nameMap.get(authorName) || null
      }
      
      // If no match, assign to random user from first 6000
      if (!userId && userIds.length > 0) {
        const randomIndex = Math.floor(Math.random() * userIds.length)
        userId = userIds[randomIndex]
        assigned++
      }
      
      if (userId) {
        const { error } = await supabase
          .from('reviews')
          .update({ user_id: userId })
          .eq('id', review.id)
        
        if (error) {
          console.log(`   ❌ Failed to fix review ${review.id}: ${error.message}`)
        } else {
          fixed++
          console.log(`   ✅ Fixed review ${review.id} - assigned to user ${userId.substring(0, 8)}...`)
        }
      }
    }
    
    console.log(`\n   ✅ Fixed ${fixed} orphaned reviews (${assigned} randomly assigned)`)
    console.log('='.repeat(70))
    
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error(error)
  }
}

fixRemainingOrphanedReviews()

