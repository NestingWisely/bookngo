/**
 * Script to update the users table role constraint to include 'super-admin'
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { Client } from 'pg'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function updateRoleConstraint() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing SUPABASE_URL or SUPABASE_PASSWORD')
    process.exit(1)
  }

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false }
  })

  try {
    await client.connect()
    console.log('✅ Connected to PostgreSQL\n')

    // Drop existing constraint
    console.log('1. Dropping existing users_role_check constraint...')
    await client.query('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check')
    console.log('✅ Constraint dropped\n')

    // Add new constraint with super-admin
    console.log('2. Adding new constraint with super-admin...')
    await client.query(`
      ALTER TABLE users 
      ADD CONSTRAINT users_role_check 
      CHECK (role IN ('admin', 'user', 'host', 'super-admin'))
    `)
    console.log('✅ New constraint added with super-admin included\n')

    console.log('='.repeat(60))
    console.log('✅ ROLE CONSTRAINT UPDATED SUCCESSFULLY!')
    console.log('='.repeat(60))
    console.log('\nAllowed role values: admin, user, host, super-admin')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

updateRoleConstraint()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

