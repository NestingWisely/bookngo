/**
 * Script to update RLS policies to use RBAC instead of users.role
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { readFileSync } from 'fs'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

import { Client } from 'pg'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function updateRLSPolicies() {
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

    // Read the migration file
    const migrationPath = resolve(process.cwd(), 'supabase/migrations/update-rls-policies-to-rbac.sql')
    console.log(`📄 Reading migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')

    console.log('🚀 Updating RLS policies to use RBAC...\n')
    
    await client.query('BEGIN')
    
    try {
      await client.query(migrationSQL)
      await client.query('COMMIT')
      
      console.log('\n' + '='.repeat(60))
      console.log('✅ RLS POLICIES UPDATED SUCCESSFULLY!')
      console.log('='.repeat(60))
      console.log('\n📋 Updated:')
      console.log('   ✅ messages table RLS policy')
      console.log('   ✅ user_verifications table RLS policy')
      console.log('\n💡 All policies now use enterprise RBAC system')
      
    } catch (error: any) {
      await client.query('ROLLBACK')
      throw error
    }

    await client.end()
  } catch (error: any) {
    console.error('\n❌ Error updating RLS policies:', error.message)
    if (error.code) {
      console.error(`   Error code: ${error.code}`)
    }
    await client.end()
    process.exit(1)
  }
}

updateRLSPolicies()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

