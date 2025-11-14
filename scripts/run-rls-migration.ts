/**
 * Script to run the RLS policies migration
 * Connects directly to PostgreSQL and executes the RLS policies migration SQL
 * 
 * Usage: npx tsx scripts/run-rls-migration.ts
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import { Client } from 'pg'
import * as dotenv from 'dotenv'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function runRLSMigration() {
  let client: Client | null = null

  try {
    // Get connection details from environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabasePassword = process.env.SUPABASE_PASSWORD || '_n7-TbEiBmF8fUg'
    
    if (!supabaseUrl) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set in .env.local')
    }

    // Extract database host from Supabase URL
    const dbHost = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
    
    // Build connection string
    const connectionString = `postgresql://postgres:${encodeURIComponent(supabasePassword)}@db.${dbHost}.supabase.co:5432/postgres?sslmode=require`

    console.log('Connecting to Supabase PostgreSQL database...\n')
    console.log(`Host: db.${dbHost}.supabase.co:5432`)
    console.log(`Region: us-west-2`)
    console.log(`Database: postgres\n`)

    client = new Client({
      connectionString,
      ssl: {
        rejectUnauthorized: false,
        require: true
      }
    })

    await client.connect()
    console.log('✅ Connected to database successfully!\n')

    // Read the RLS migration SQL file
    const migrationPath = join(process.cwd(), 'supabase', 'migrations', 'update-rls-policies.sql')
    console.log(`Reading RLS migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')
    
    console.log('Executing RLS policies migration...\n')
    console.log('This may take a few moments...\n')

    // Execute the entire SQL file
    await client.query(migrationSQL)

    console.log('✅ RLS policies migration completed successfully!\n')

  } catch (error: any) {
    console.error('\n❌ Error running RLS migration:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    if (error.hint) {
      console.error(`Hint: ${error.hint}`)
    }
    console.error('\nStack trace:', error.stack)
    process.exit(1)
  } finally {
    if (client) {
      await client.end()
      console.log('\n✅ Database connection closed')
    }
  }
}

// Run the migration
runRLSMigration()

