import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

interface Config {
  /** How often to check for orphaned services (in milliseconds) */
  checkInterval: number
  /** How many services to process per batch */
  batchSize: number
  /** Whether to run continuously or just once */
  continuous: boolean
}

const DEFAULT_CONFIG: Config = {
  checkInterval: 60000, // 1 minute
  batchSize: 50,
  continuous: true,
}

let isRunning = false
let shouldStop = false

async function linkOrphanedServices(batchSize: number = 50) {
  const supabase = createAdminClient()
  
  try {
    // Step 1: Find services without user_id
    const { data: orphanedServices, error: servicesError } = await supabase
      .from('services')
      .select('id, title, user_id')
      .is('user_id', null)
      .limit(batchSize)
    
    if (servicesError) {
      console.error('❌ Error fetching orphaned services:', servicesError.message)
      return { linked: 0, errors: 1 }
    }
    
    if (!orphanedServices || orphanedServices.length === 0) {
      return { linked: 0, errors: 0, message: 'No orphaned services found' }
    }
    
    // Step 2: Find users without services
    const { data: allUsers, error: usersError } = await supabase
      .from('users')
      .select('id, first_name, last_name, email')
      .order('created_at', { ascending: true })
    
    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message)
      return { linked: 0, errors: 1 }
    }
    
    // Get users that already have services
    const { data: servicesWithUsers } = await supabase
      .from('services')
      .select('user_id')
      .not('user_id', 'is', null)
    
    const usersWithServices = new Set(
      servicesWithUsers?.map(s => s.user_id).filter(Boolean) || []
    )
    
    // Filter to get users without services
    const availableUsers = allUsers?.filter(user => !usersWithServices.has(user.id)) || []
    
    if (availableUsers.length === 0) {
      return { linked: 0, errors: 0, message: 'No available users found' }
    }
    
    // Step 3: Match and update services
    const maxAssignments = Math.min(orphanedServices.length, availableUsers.length)
    let successCount = 0
    let errorCount = 0
    
    for (let i = 0; i < maxAssignments; i++) {
      if (shouldStop) break
      
      const service = orphanedServices[i]
      const user = availableUsers[i % availableUsers.length]
      
      const { error: updateError } = await supabase
        .from('services')
        .update({ user_id: user.id })
        .eq('id', service.id)
      
      if (updateError) {
        console.error(`   ❌ Failed to link "${service.title}":`, updateError.message)
        errorCount++
      } else {
        successCount++
      }
    }
    
    return { linked: successCount, errors: errorCount }
  } catch (error: any) {
    console.error('❌ Error in linkOrphanedServices:', error.message)
    return { linked: 0, errors: 1 }
  }
}

async function runAutoLinker(config: Config = DEFAULT_CONFIG) {
  if (isRunning) {
    console.log('⚠️  Auto-linker is already running')
    return
  }
  
  isRunning = true
  shouldStop = false
  
  console.log('🚀 Starting Auto-Linker for Orphaned Services')
  console.log('='.repeat(70))
  console.log(`Configuration:`)
  console.log(`  Check Interval: ${config.checkInterval / 1000}s`)
  console.log(`  Batch Size: ${config.batchSize}`)
  console.log(`  Continuous: ${config.continuous ? 'Yes' : 'No'}`)
  console.log('='.repeat(70))
  console.log('\nPress Ctrl+C to stop\n')
  
  const processBatch = async () => {
    if (shouldStop) {
      console.log('\n🛑 Stopping auto-linker...')
      isRunning = false
      return
    }
    
    const timestamp = new Date().toISOString()
    console.log(`\n[${timestamp}] Checking for orphaned services...`)
    
    const result = await linkOrphanedServices(config.batchSize)
    
    if (result.message) {
      console.log(`   ℹ️  ${result.message}`)
    } else {
      console.log(`   ✅ Linked ${result.linked} service(s)`)
      if (result.errors > 0) {
        console.log(`   ⚠️  ${result.errors} error(s)`)
      }
    }
    
    if (config.continuous && !shouldStop) {
      setTimeout(processBatch, config.checkInterval)
    } else {
      isRunning = false
      console.log('\n✅ Auto-linker finished')
    }
  }
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n\n🛑 Received SIGINT, stopping gracefully...')
    shouldStop = true
  })
  
  process.on('SIGTERM', () => {
    console.log('\n\n🛑 Received SIGTERM, stopping gracefully...')
    shouldStop = true
  })
  
  // Start processing
  await processBatch()
}

// Run if called directly
if (require.main === module) {
  const args = process.argv.slice(2)
  const config: Config = { ...DEFAULT_CONFIG }
  
  // Parse command line arguments
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--interval' && args[i + 1]) {
      config.checkInterval = parseInt(args[i + 1]) * 1000
      i++
    } else if (args[i] === '--batch-size' && args[i + 1]) {
      config.batchSize = parseInt(args[i + 1])
      i++
    } else if (args[i] === '--once') {
      config.continuous = false
    } else if (args[i] === '--help') {
      console.log(`
Auto-Linker for Orphaned Services

Usage:
  npx tsx scripts/auto-link-orphaned-services.ts [options]

Options:
  --interval <seconds>    Check interval in seconds (default: 60)
  --batch-size <number>   Number of services to process per batch (default: 50)
  --once                  Run once and exit (default: continuous)
  --help                  Show this help message

Examples:
  # Run continuously, checking every 60 seconds
  npx tsx scripts/auto-link-orphaned-services.ts

  # Run once and exit
  npx tsx scripts/auto-link-orphaned-services.ts --once

  # Check every 5 minutes, process 100 services per batch
  npx tsx scripts/auto-link-orphaned-services.ts --interval 300 --batch-size 100
`)
      process.exit(0)
    }
  }
  
  runAutoLinker(config).catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })
}

export { runAutoLinker, linkOrphanedServices }

