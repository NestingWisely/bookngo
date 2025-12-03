/**
 * Script to run the enterprise RBAC migration
 * This creates the complete role-based access control system
 */

import { config } from 'dotenv'
import { resolve } from 'path'
import { readFileSync } from 'fs'
import { Client } from 'pg'

// Load environment variables from .env.local
config({ path: resolve(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function runRBACMigration() {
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
    const migrationPath = resolve(process.cwd(), 'supabase/migrations/create-enterprise-rbac-system.sql')
    console.log(`📄 Reading migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')

    // Split by semicolons and execute each statement
    // Note: This is a simplified approach. For production, use a proper SQL parser
    console.log('🚀 Running enterprise RBAC migration...\n')
    
    // Execute the entire migration as one transaction
    await client.query('BEGIN')
    
    try {
      await client.query(migrationSQL)
      await client.query('COMMIT')
      
      console.log('\n' + '='.repeat(60))
      console.log('✅ ENTERPRISE RBAC MIGRATION COMPLETED SUCCESSFULLY!')
      console.log('='.repeat(60))
      console.log('\n📋 Created:')
      console.log('   ✅ roles table')
      console.log('   ✅ permissions table')
      console.log('   ✅ role_permissions junction table')
      console.log('   ✅ user_roles junction table')
      console.log('   ✅ role_assignments_audit table')
      console.log('   ✅ Helper functions (user_has_permission, user_has_role, get_user_permissions)')
      console.log('   ✅ Audit trigger')
      console.log('   ✅ Row Level Security policies')
      console.log('   ✅ Default roles and permissions seeded')
      console.log('   ✅ Existing user roles migrated')
      
      console.log('\n💡 Next steps:')
      console.log('   1. Update your application code to use the new RBAC functions')
      console.log('   2. Test permission checks in your API routes')
      console.log('   3. Gradually migrate from old role checks to new permission checks')
      console.log('   4. Monitor the role_assignments_audit table for role changes')
      
    } catch (error: any) {
      await client.query('ROLLBACK')
      throw error
    }

    await client.end()
  } catch (error: any) {
    console.error('\n❌ Error running migration:', error.message)
    if (error.code) {
      console.error(`   Error code: ${error.code}`)
    }
    if (error.position) {
      console.error(`   Error position: ${error.position}`)
    }
    await client.end()
    process.exit(1)
  }
}

runRBACMigration()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })

