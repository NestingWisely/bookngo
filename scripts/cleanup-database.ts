import { Client } from 'pg'
import * as dotenv from 'dotenv'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
  console.error('Error: Missing required environment variables')
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_PASSWORD')
  process.exit(1)
}

// Extract database connection details from Supabase URL
const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
const dbHost = `db.${projectRef}.supabase.co`
const dbPort = 5432
const dbUser = 'postgres'
const dbName = 'postgres'

async function runCleanup() {
  const client = new Client({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: SUPABASE_PASSWORD,
    database: dbName,
    ssl: {
      rejectUnauthorized: false,
      require: true,
    },
  })

  try {
    console.log('🔌 Connecting to Supabase database...')
    await client.connect()
    console.log('✅ Connected to database\n')

    // Get initial counts
    console.log('📊 Initial Database Counts:')
    const initialAuthUsers = await client.query('SELECT COUNT(*) FROM auth.users')
    const initialPublicUsers = await client.query('SELECT COUNT(*) FROM public.users')
    const initialServices = await client.query('SELECT COUNT(*) FROM services')
    const initialHosts = await client.query('SELECT COUNT(*) FROM hosts')
    const initialReviews = await client.query('SELECT COUNT(*) FROM reviews')
    
    console.log(`   auth.users: ${initialAuthUsers.rows[0].count}`)
    console.log(`   public.users: ${initialPublicUsers.rows[0].count}`)
    console.log(`   services: ${initialServices.rows[0].count}`)
    console.log(`   hosts: ${initialHosts.rows[0].count}`)
    console.log(`   reviews: ${initialReviews.rows[0].count}\n`)

    // Step 1: Trim users to 5000
    console.log('🔧 Step 1: Trimming users to 5000...')
    const trimMigration = readFileSync(
      join(process.cwd(), 'supabase/migrations/trim-users-to-5000.sql'),
      'utf-8'
    )
    await client.query(trimMigration)
    console.log('✅ Users trimmed to 5000\n')

    // Step 2: Clean up orphaned data
    console.log('🔧 Step 2: Cleaning up orphaned data...')
    const cleanupMigration = readFileSync(
      join(process.cwd(), 'supabase/migrations/cleanup-orphaned-data.sql'),
      'utf-8'
    )
    await client.query(cleanupMigration)
    console.log('✅ Orphaned data cleaned up\n')

    // Get final counts
    console.log('📊 Final Database Counts:')
    const finalAuthUsers = await client.query('SELECT COUNT(*) FROM auth.users')
    const finalPublicUsers = await client.query('SELECT COUNT(*) FROM public.users')
    const finalServices = await client.query('SELECT COUNT(*) FROM services')
    const finalHosts = await client.query('SELECT COUNT(*) FROM hosts')
    const finalReviews = await client.query('SELECT COUNT(*) FROM reviews')
    const finalPackages = await client.query('SELECT COUNT(*) FROM service_packages')
    const finalQualifications = await client.query('SELECT COUNT(*) FROM qualifications')
    const finalImages = await client.query('SELECT COUNT(*) FROM images')
    
    console.log(`   auth.users: ${finalAuthUsers.rows[0].count} (was ${initialAuthUsers.rows[0].count})`)
    console.log(`   public.users: ${finalPublicUsers.rows[0].count} (was ${initialPublicUsers.rows[0].count})`)
    console.log(`   services: ${finalServices.rows[0].count} (was ${initialServices.rows[0].count})`)
    console.log(`   hosts: ${finalHosts.rows[0].count} (was ${initialHosts.rows[0].count})`)
    console.log(`   reviews: ${finalReviews.rows[0].count} (was ${initialReviews.rows[0].count})`)
    console.log(`   packages: ${finalPackages.rows[0].count}`)
    console.log(`   qualifications: ${finalQualifications.rows[0].count}`)
    console.log(`   images: ${finalImages.rows[0].count}\n`)

    // Verify user count is exactly 5000
    console.log('🔍 Verifying user count...')
    const userCountCheck = await client.query('SELECT COUNT(*) FROM auth.users')
    const userCount = parseInt(userCountCheck.rows[0].count)
    
    if (userCount === 5000) {
      console.log(`✅ User count is exactly 5000 as expected`)
    } else {
      console.warn(`⚠️  User count is ${userCount}, expected 5000`)
    }
    
    // Verify data integrity
    console.log('\n🔍 Verifying data integrity...')
    
    // Check for services without hosts
    const orphanedServices = await client.query(`
      SELECT COUNT(*) 
      FROM services 
      WHERE host_id IS NOT NULL 
      AND host_id NOT IN (SELECT id FROM hosts)
    `)
    
    // Check for services without categories
    const orphanedServicesCategory = await client.query(`
      SELECT COUNT(*) 
      FROM services 
      WHERE category_id IS NOT NULL 
      AND category_id NOT IN (SELECT id FROM categories)
    `)
    
    // Check for reviews without users
    const orphanedReviews = await client.query(`
      SELECT COUNT(*) 
      FROM reviews 
      WHERE user_id IS NOT NULL 
      AND user_id NOT IN (SELECT id FROM public.users)
    `)
    
    // Check for orphaned packages
    const orphanedPackages = await client.query(`
      SELECT COUNT(*) 
      FROM service_packages 
      WHERE service_id NOT IN (SELECT id FROM services)
    `)
    
    // Check for orphaned portfolio images
    const orphanedPortfolioImages = await client.query(`
      SELECT COUNT(*) 
      FROM service_portfolio_images 
      WHERE service_id NOT IN (SELECT id FROM services)
      OR image_id NOT IN (SELECT id FROM images)
    `)
    
    // Check for orphaned qualifications
    const orphanedQualifications = await client.query(`
      SELECT COUNT(*) 
      FROM qualifications 
      WHERE host_id NOT IN (SELECT id FROM hosts)
    `)
    
    // Check for orphaned profiles
    const orphanedProfiles = await client.query(`
      SELECT COUNT(*) 
      FROM profiles 
      WHERE user_id NOT IN (SELECT id FROM public.users)
    `)
    
    console.log(`   Services without hosts: ${orphanedServices.rows[0].count}`)
    console.log(`   Services without categories: ${orphanedServicesCategory.rows[0].count}`)
    console.log(`   Reviews without users: ${orphanedReviews.rows[0].count}`)
    console.log(`   Packages without services: ${orphanedPackages.rows[0].count}`)
    console.log(`   Portfolio images without services/images: ${orphanedPortfolioImages.rows[0].count}`)
    console.log(`   Qualifications without hosts: ${orphanedQualifications.rows[0].count}`)
    console.log(`   Profiles without users: ${orphanedProfiles.rows[0].count}`)
    
    const allChecksPassed = 
      parseInt(orphanedServices.rows[0].count) === 0 && 
      parseInt(orphanedServicesCategory.rows[0].count) === 0 && 
      parseInt(orphanedReviews.rows[0].count) === 0 &&
      parseInt(orphanedPackages.rows[0].count) === 0 &&
      parseInt(orphanedPortfolioImages.rows[0].count) === 0 &&
      parseInt(orphanedQualifications.rows[0].count) === 0 &&
      parseInt(orphanedProfiles.rows[0].count) === 0
    
    if (allChecksPassed) {
      console.log('\n✅ All data integrity checks passed!')
    } else {
      console.warn('\n⚠️  Some orphaned data may still exist')
    }

    console.log('✅ Database cleanup completed successfully!')
  } catch (error: any) {
    console.error('\n❌ Cleanup failed:')
    console.error(error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    process.exit(1)
  } finally {
    await client.end()
  }
}

runCleanup()

