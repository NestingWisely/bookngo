import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { execSync } from 'child_process'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

interface MigrationResult {
  success: boolean
  method: 'cli' | 'direct' | 'none'
  error?: string
}

/**
 * Check if Supabase CLI is available and project is linked
 */
async function checkSupabaseCLI(): Promise<{ available: boolean; linked: boolean; reason?: string }> {
  try {
    // Check if supabase command exists
    try {
      execSync('supabase --version', { stdio: 'ignore' })
    } catch {
      return { 
        available: false, 
        linked: false, 
        reason: 'Supabase CLI not installed. Install with: npm install -g supabase'
      }
    }
    
    // Check if project is linked
    try {
      const status = execSync('supabase status', { 
        stdio: 'pipe',
        encoding: 'utf-8',
        timeout: 5000
      })
      // If status command succeeds, project is likely linked
      const isLinked = status.includes('API URL') || status.includes('DB URL') || status.includes('project_id')
      return { 
        available: true, 
        linked: isLinked,
        reason: isLinked ? 'CLI available and project linked' : 'CLI available but project not linked. Run: supabase link'
      }
    } catch (error: any) {
      // Status command failed, project not linked
      return { 
        available: true, 
        linked: false,
        reason: 'CLI available but project not linked. Run: supabase link --project-ref <your-project-ref>'
      }
    }
  } catch (error: any) {
    return { 
      available: false, 
      linked: false, 
      reason: `CLI check failed: ${error.message}`
    }
  }
}

/**
 * Execute migration using Supabase CLI
 */
async function executeViaCLI(sqlFile: string): Promise<MigrationResult> {
  try {
    console.log('📦 Attempting to execute via Supabase CLI...\n')
    
    // Read SQL file
    const sqlPath = join(process.cwd(), sqlFile)
    const sqlContent = readFileSync(sqlPath, 'utf-8')
    
    // Try to execute via CLI
    // Note: Supabase CLI doesn't have a direct "execute SQL file" command
    // We'll need to use db push for migrations or execute SQL directly
    // For now, we'll try using psql through the CLI connection
    
    // Check if we can get connection info from CLI
    const dbUrl = execSync('supabase status --output json', {
      stdio: 'pipe',
      encoding: 'utf-8'
    })
    
    // Parse DB URL from status (if available)
    // If CLI method is complex, fall back to direct connection
    console.log('⚠️  CLI method requires additional setup. Falling back to direct connection...\n')
    return { success: false, method: 'cli', error: 'CLI method not fully implemented' }
    
  } catch (error: any) {
    return { success: false, method: 'cli', error: error.message }
  }
}

/**
 * Execute migration using direct PostgreSQL connection
 */
async function executeViaDirectConnection(sqlFile: string): Promise<MigrationResult> {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    return {
      success: false,
      method: 'direct',
      error: 'Missing SUPABASE_URL or SUPABASE_PASSWORD in .env.local'
    }
  }

  try {
    console.log('🔌 Executing via direct PostgreSQL connection...\n')
    
    // Extract project ref from URL
    const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
    
    // Build connection string
    // Try different connection formats for Supabase
    const connectionStrings = [
      // Pooler connection (recommended)
      `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`,
      // Direct connection
      `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require`,
      // Alternative pooler
      `postgresql://postgres:${encodeURIComponent(SUPABASE_PASSWORD)}@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`
    ]

    const sqlPath = join(process.cwd(), sqlFile)
    const fullSQL = readFileSync(sqlPath, 'utf-8')

    // Set environment variable to handle SSL certificate issues
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

    let lastError: Error | null = null

    // Try each connection string until one works
    for (const connectionString of connectionStrings) {
      const client = new Client({
        connectionString,
        ssl: {
          rejectUnauthorized: false
        },
        statement_timeout: 0, // No timeout (disabled)
        query_timeout: 0, // No timeout (disabled)
      })

      try {
        await client.connect()
        console.log('✅ Connected to database\n')
        console.log('Executing SQL (this may take a while)...\n')

        // Set up notice handler to show progress from RAISE NOTICE statements
        let lastNoticeTime = Date.now()
        client.on('notice', (msg) => {
          const now = Date.now()
          // Always show notices, and add timestamp if it's been a while
          if (now - lastNoticeTime > 5000) {
            console.log(`\n   [${new Date().toLocaleTimeString()}] ${msg.message}`)
          } else {
            console.log(`   ${msg.message}`)
          }
          lastNoticeTime = now
        })
        
        // Also set up error handler
        client.on('error', (err) => {
          console.error(`\n❌ Database error: ${err.message}`)
        })

        await client.query(fullSQL)
        console.log('\n✅ SQL executed successfully!\n')

        await client.end()

        console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
        await new Promise(resolve => setTimeout(resolve, 30000))

        console.log('✅ Migration completed successfully!')
        return { success: true, method: 'direct' }

      } catch (error: any) {
        lastError = error
        try {
          await client.end()
        } catch {}
        
        // If connection failed, try next connection string
        if (error.message.includes('connection') || error.message.includes('ECONNREFUSED')) {
          console.log(`⚠️  Connection attempt failed, trying alternative...\n`)
          continue
        } else {
          // SQL execution error - don't try other connections
          throw error
        }
      }
    }

    // All connection attempts failed
    throw lastError || new Error('All connection attempts failed')

  } catch (error: any) {
    return {
      success: false,
      method: 'direct',
      error: error.message
    }
  }
}

/**
 * Main migration runner
 */
async function runMigration() {
  const sqlFile = process.argv[2]

  if (!sqlFile) {
    console.error('❌ Please provide SQL file path')
    console.error('Usage: npx tsx scripts/run-migration-unified.ts <path-to-sql-file>')
    process.exit(1)
  }

  console.log('🚀 Unified Migration Runner\n')
  console.log('='.repeat(70))
  console.log(`📄 Migration file: ${sqlFile}\n`)

  let result: MigrationResult

  // Step 1: Check Supabase CLI
  console.log('🔍 Checking for Supabase CLI...\n')
  const cliStatus = await checkSupabaseCLI()
  
  if (cliStatus.available && cliStatus.linked) {
    console.log('✅ Supabase CLI detected and project is linked\n')
    result = await executeViaCLI(sqlFile)
    
    // If CLI method failed, fall back to direct connection
    if (!result.success) {
      console.log('\n' + '='.repeat(70))
      console.log('⚠️  CLI method failed, falling back to direct connection...\n')
      console.log('='.repeat(70) + '\n')
    }
  } else {
    if (cliStatus.available && !cliStatus.linked) {
      console.log(`⚠️  ${cliStatus.reason}\n`)
    } else {
      console.log(`ℹ️  ${cliStatus.reason}\n`)
    }
    console.log('📡 Using direct PostgreSQL connection method instead...\n')
    result = { success: false, method: 'none' }
  }

  // Step 2: Try direct connection (if CLI failed or unavailable)
  if (!result.success) {
    result = await executeViaDirectConnection(sqlFile)
  }

  // Final result
  console.log('\n' + '='.repeat(70))
  console.log('📊 MIGRATION RESULT')
  console.log('='.repeat(70))
  console.log(`Method used: ${result.method.toUpperCase()}`)
  
  if (result.success) {
    console.log('Status: ✅ SUCCESS')
    process.exit(0)
  } else {
    console.log('Status: ❌ FAILED')
    console.log(`Error: ${result.error}`)
    console.log('\n💡 Alternative: Run the SQL manually in Supabase Dashboard SQL Editor')
    process.exit(1)
  }
}

runMigration().catch((error) => {
  console.error('\n❌ Fatal error:', error.message)
  process.exit(1)
})

