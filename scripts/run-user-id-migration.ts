import { Client } from 'pg'
import * as dotenv from 'dotenv'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function runMigration() {
  let client: Client | null = null

  try {
    // Get connection details from environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabasePassword = process.env.SUPABASE_PASSWORD || '_n7-TbEiBmF8fUg'
    
    if (!supabaseUrl) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set in .env.local')
    }

    // Extract database host from Supabase URL
    // Format: https://kchaizbrxmgfxgohegvp.supabase.co
    const projectRef = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
    const dbHost = `db.${projectRef}.supabase.co`
    
    // Build connection string - try different formats
    // First try with project ref in connection string
    let connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(supabasePassword)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`
    
    // Alternative format if pooler doesn't work
    const connectionStringDirect = `postgresql://postgres:${encodeURIComponent(supabasePassword)}@${dbHost}:5432/postgres?sslmode=require`

    console.log('Connecting to Supabase PostgreSQL database...\n')
    console.log(`Trying connection string format...\n`)

    // Try pooler connection first
    client = new Client({
      connectionString,
      ssl: {
        rejectUnauthorized: false,
        require: true
      }
    })

    try {
      await client.connect()
      console.log('✅ Connected via pooler successfully!\n')
    } catch (poolerError: any) {
      console.log('⚠️  Pooler connection failed, trying direct connection...\n')
      await client.end()
      
      // Try direct connection
      client = new Client({
        connectionString: connectionStringDirect,
        ssl: {
          rejectUnauthorized: false,
          require: true
        }
      })
      
      await client.connect()
      console.log('✅ Connected via direct connection successfully!\n')
    }

    // Read and execute migration
    console.log('📄 Reading user_id migration...')
    const migration = readFileSync(
      join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
      'utf-8'
    )

    console.log('🚀 Executing user_id migration...')
    await client.query(migration)
    console.log('✅ User ID migration completed successfully!\n')

    // Verify column exists
    console.log('🔍 Verifying user_id column...')
    const columnCheck = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'services'
      AND column_name = 'user_id'
    `)

    if (columnCheck.rows.length > 0) {
      console.log('✅ Column "user_id" exists in services table')
      console.log(`   Type: ${columnCheck.rows[0].data_type}\n`)
    } else {
      console.warn('⚠️  Warning: Column not found (but migration may have succeeded)\n')
    }

    // Check current status
    const statusCheck = await client.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(user_id) as with_user_id,
        COUNT(*) - COUNT(user_id) as orphaned
      FROM services
    `)

    if (statusCheck.rows.length > 0) {
      const stats = statusCheck.rows[0]
      console.log('📊 Current service status:')
      console.log(`   Total services: ${stats.total}`)
      console.log(`   Services with user_id: ${stats.with_user_id}`)
      console.log(`   Orphaned services: ${stats.orphaned}\n`)
    }

    console.log('✅ Migration completed successfully!')
    console.log('\n💡 Next step: Run the data migration to link services to users:')
    console.log('   npx tsx scripts/migrate-services-to-user-ownership.ts\n')
  } catch (error: any) {
    console.error('\n❌ Migration failed:')
    console.error(error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    process.exit(1)
  } finally {
    if (client) {
      await client.end()
    }
  }
}

runMigration()
