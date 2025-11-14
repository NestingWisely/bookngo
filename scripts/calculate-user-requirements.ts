/**
 * Calculate user requirements for seed script
 */

import { enterpriseSeedConfig } from './config/seed-config'

// Calculate estimated reviewer count
const estimatedReviewerCount = Math.ceil(
  enterpriseSeedConfig.totalServices * 
  (enterpriseSeedConfig.reviews.servicesWithReviews / 100) * 
  ((enterpriseSeedConfig.reviews.reviewsPerService.min + enterpriseSeedConfig.reviews.reviewsPerService.max) / 2)
)

const hostCount = enterpriseSeedConfig.hosts.total

console.log('📊 User Requirements for Seed Script:\n')
console.log('='.repeat(60))
console.log(`\n🎯 Configuration:`)
console.log(`   Total services: ${enterpriseSeedConfig.totalServices}`)
console.log(`   Services with reviews: ${enterpriseSeedConfig.reviews.servicesWithReviews}%`)
console.log(`   Reviews per service: ${enterpriseSeedConfig.reviews.reviewsPerService.min}-${enterpriseSeedConfig.reviews.reviewsPerService.max}`)
console.log(`   Total hosts needed: ${hostCount}`)

console.log(`\n👥 User Requirements:`)
console.log(`   Hosts needed: ${hostCount}`)
console.log(`   Estimated reviewers needed: ~${estimatedReviewerCount}`)
console.log(`   Total users needed: ${hostCount + estimatedReviewerCount}`)

console.log(`\n💡 Important Notes:`)
console.log(`   - The seed script does NOT create new users`)
console.log(`   - It uses EXISTING users from public.users table`)
console.log(`   - It will use the first 5,000 users (ordered by created_at)`)
console.log(`   - First ${hostCount} users will be used as hosts`)
console.log(`   - Remaining users will be used as reviewers`)

console.log(`\n✅ Current Status:`)
console.log(`   You have 5,000 users available (after cleanup)`)
console.log(`   This is ${hostCount + estimatedReviewerCount - 5000 >= 0 ? 'INSUFFICIENT' : 'SUFFICIENT'}`)
if (hostCount + estimatedReviewerCount > 5000) {
  console.log(`   ⚠️  Need ${hostCount + estimatedReviewerCount - 5000} more users`)
  console.log(`   💡 The script will reuse users for reviews if needed`)
} else {
  console.log(`   ✅ You have enough users (${5000 - (hostCount + estimatedReviewerCount)} extra)`)
}

console.log('\n' + '='.repeat(60) + '\n')

