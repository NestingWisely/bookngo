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

async function runMigration() {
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

    // Read and execute migration
    console.log('📄 Reading host reply migration...')
    const migration = readFileSync(
      join(process.cwd(), 'supabase/migrations/add-host-reply-to-reviews.sql'),
      'utf-8'
    )

    console.log('🚀 Executing host reply migration...')
    await client.query(migration)
    console.log('✅ Host reply migration completed successfully!\n')

    // Verify column exists
    console.log('🔍 Verifying host_reply column...')
    const columnCheck = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'reviews'
      AND column_name = 'host_reply'
    `)

    if (columnCheck.rows.length > 0) {
      console.log('✅ Column "host_reply" exists in reviews table')
      console.log(`   Type: ${columnCheck.rows[0].data_type}\n`)
    } else {
      console.warn('⚠️  Warning: Column not found (but migration may have succeeded)\n')
    }

    console.log('✅ Migration completed successfully!')
    console.log('\n💡 Reviews table now supports host replies.')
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
    await client.end()
  }
}

runMigration()

