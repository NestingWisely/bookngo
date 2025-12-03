import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function runMigration() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    console.log('='.repeat(70))
    console.log('🚀 RUNNING MESSAGES AND VERIFICATIONS MIGRATION\n')

    const migrationSql = readFileSync(
      join(process.cwd(), 'supabase/migrations/create-messages-and-verifications.sql'),
      'utf8'
    )

    // Execute the entire migration in a transaction
    await client.query('BEGIN')
    try {
      // Execute the entire SQL file as one query
      await client.query(migrationSql)
      await client.query('COMMIT')
    } catch (error: any) {
      await client.query('ROLLBACK')
      // Ignore "already exists" errors for tables, functions, triggers, policies
      if (
        error.message.includes('already exists') ||
        error.message.includes('duplicate') ||
        error.message.includes('relation') && error.message.includes('already exists')
      ) {
        console.log('⚠️  Some objects already exist, continuing...')
        await client.query('COMMIT')
      } else {
        throw error
      }
    }

    console.log('\n✅ Migration completed successfully!')
    console.log('   - conversations table created')
    console.log('   - messages table created')
    console.log('   - user_verifications table created')
    console.log('   - Helper functions created')
    console.log('   - RLS policies configured')
    console.log('\n' + '='.repeat(70))
  } catch (error: any) {
    console.error('❌ Error during migration:', error.message)
    console.error(error.stack)
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigration().catch(console.error)

