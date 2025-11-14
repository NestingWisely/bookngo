/**
 * Check the status of the service detail data migration
 * 
 * Usage: npx tsx scripts/check-migration-status.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'
import { enterpriseSeedConfig } from './config/seed-config'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkMigrationStatus() {
  const supabase = createAdminClient()
  
  console.log('📊 MIGRATION STATUS CHECK\n')
  console.log('='.repeat(60))
  
  try {
    // Get total services
    const { count: totalServices } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
    
    console.log(`\n📋 TOTAL SERVICES: ${totalServices || 0}`)
    
    // Check packages
    console.log('\n📦 PACKAGES:')
    const { count: totalPackages } = await supabase
      .from('service_packages')
      .select('*', { count: 'exact', head: true })
    
    const { data: servicesWithPackages } = await supabase
      .from('service_packages')
      .select('service_id')
    
    const uniqueServicesWithPackages = new Set(
      servicesWithPackages?.map((p: any) => p.service_id) || []
    )
    
    const targetServicesWithPackages = Math.round(
      (totalServices || 0) * (enterpriseSeedConfig.packages.servicesWithPackages / 100)
    )
    
    console.log(`   Total packages: ${totalPackages || 0}`)
    console.log(`   Services with packages: ${uniqueServicesWithPackages.size}/${totalServices || 0}`)
    console.log(`   Target: ${targetServicesWithPackages} services (${enterpriseSeedConfig.packages.servicesWithPackages}%)`)
    console.log(`   Status: ${uniqueServicesWithPackages.size >= targetServicesWithPackages ? '✅ COMPLETE' : '⏳ IN PROGRESS'}`)
    
    // Check reviews
    console.log('\n⭐ REVIEWS:')
    const { count: totalReviews } = await supabase
      .from('reviews')
      .select('*', { count: 'exact', head: true })
    
    const { data: servicesWithReviews } = await supabase
      .from('reviews')
      .select('service_id')
    
    const uniqueServicesWithReviews = new Set(
      servicesWithReviews?.map((r: any) => r.service_id) || []
    )
    
    const targetServicesWithReviews = Math.round(
      (totalServices || 0) * (enterpriseSeedConfig.reviews.servicesWithReviews / 100)
    )
    
    console.log(`   Total reviews: ${totalReviews || 0}`)
    console.log(`   Services with reviews: ${uniqueServicesWithReviews.size}/${totalServices || 0}`)
    console.log(`   Target: ${targetServicesWithReviews} services (${enterpriseSeedConfig.reviews.servicesWithReviews}%)`)
    console.log(`   Status: ${uniqueServicesWithReviews.size >= targetServicesWithReviews ? '✅ COMPLETE' : '⏳ IN PROGRESS'}`)
    
    // Check portfolio images
    console.log('\n🖼️  PORTFOLIO IMAGES:')
    const { count: totalPortfolioImages } = await supabase
      .from('service_portfolio_images')
      .select('*', { count: 'exact', head: true })
    
    const { data: servicesWithPortfolio } = await supabase
      .from('service_portfolio_images')
      .select('service_id')
    
    const uniqueServicesWithPortfolio = new Set(
      servicesWithPortfolio?.map((p: any) => p.service_id) || []
    )
    
    const targetServicesWithPortfolio = Math.round(
      (totalServices || 0) * (enterpriseSeedConfig.portfolio.servicesWithPortfolio / 100)
    )
    
    console.log(`   Total portfolio images: ${totalPortfolioImages || 0}`)
    console.log(`   Services with portfolio: ${uniqueServicesWithPortfolio.size}/${totalServices || 0}`)
    console.log(`   Target: ${targetServicesWithPortfolio} services (${enterpriseSeedConfig.portfolio.servicesWithPortfolio}%)`)
    console.log(`   Status: ${uniqueServicesWithPortfolio.size >= targetServicesWithPortfolio ? '✅ COMPLETE' : '⏳ IN PROGRESS'}`)
    
    // Overall completion
    console.log('\n' + '='.repeat(60))
    console.log('📈 OVERALL STATUS:')
    
    const packagesComplete = uniqueServicesWithPackages.size >= targetServicesWithPackages
    const reviewsComplete = uniqueServicesWithReviews.size >= targetServicesWithReviews
    const portfolioComplete = uniqueServicesWithPortfolio.size >= targetServicesWithPortfolio
    
    const allComplete = packagesComplete && reviewsComplete && portfolioComplete
    
    if (allComplete) {
      console.log('✅ ALL STAGES COMPLETE!')
      console.log('💡 You can remove all stages from the migration script')
    } else {
      console.log('⏳ MIGRATION IN PROGRESS')
      console.log(`   ${packagesComplete ? '✅' : '⏳'} Packages: ${packagesComplete ? 'Complete' : 'In Progress'}`)
      console.log(`   ${reviewsComplete ? '✅' : '⏳'} Reviews: ${reviewsComplete ? 'Complete' : 'In Progress'}`)
      console.log(`   ${portfolioComplete ? '✅' : '⏳'} Portfolio: ${portfolioComplete ? 'Complete' : 'In Progress'}`)
    }
    
    console.log('\n')
    
  } catch (error: any) {
    console.error('\n❌ Error checking migration status:')
    console.error(error.message)
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

checkMigrationStatus()

