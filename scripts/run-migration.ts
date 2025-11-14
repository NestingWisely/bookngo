/**
 * Script to run the extended schema migration
 * Connects directly to PostgreSQL and executes the migration SQL
 * 
 * Usage: npx tsx scripts/run-migration.ts
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import { Client } from 'pg'
import * as dotenv from 'dotenv'

// Load environment variables from .env.local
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
    const dbHost = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
    
    // Build connection string
    // Region: us-west-2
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

    // Check if base schema exists
    console.log('Checking if base schema exists...\n')
    const baseTablesCheck = await client.query(
      `SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'services'
      )`
    )

    const servicesTableExists = baseTablesCheck.rows[0].exists

    if (!servicesTableExists) {
      console.log('⚠️  Base schema not found. Running base schema migration first...\n')
      
      // Read and execute base schema
      const baseSchemaPath = join(process.cwd(), 'supabase', 'schema.sql')
      console.log(`Reading base schema file: ${baseSchemaPath}\n`)
      
      const baseSchemaSQL = readFileSync(baseSchemaPath, 'utf-8')
      console.log('Executing base schema migration...\n')
      
      await client.query(baseSchemaSQL)
      console.log('✅ Base schema migration completed!\n')
    } else {
      console.log('✅ Base schema already exists. Skipping base schema migration.\n')
    }

    // Read the extended migration SQL file
    const migrationPath = join(process.cwd(), 'supabase', 'migrations', 'extend-schema.sql')
    console.log(`Reading extended migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')
    
    console.log('Executing extended migration...\n')
    console.log('This may take a few moments...\n')

    // Execute the entire SQL file
    await client.query(migrationSQL)

    console.log('✅ Extended migration completed successfully!\n')
    console.log('Verifying tables...\n')

    // Verify tables were created
    const tables = ['hosts', 'service_packages', 'qualifications', 'reviews']
    const results: { table: string; exists: boolean }[] = []
    
    for (const table of tables) {
      const result = await client.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = $1
        )`,
        [table]
      )
      const exists = result.rows[0].exists
      results.push({ table, exists })
      
      if (exists) {
        console.log(`✅ Table '${table}' exists`)
      } else {
        console.log(`❌ Table '${table}' does not exist`)
      }
    }

    // Check if services table has new columns
    console.log('\nVerifying services table columns...\n')
    const columnsToCheck = [
      'host_id',
      'full_description',
      'short_description',
      'service_type',
      'service_location',
      'availability',
      'cancellation_policy_type',
      'guest_requirements_min_age',
      'location_service_areas',
      'portfolio_images'
    ]

    for (const column of columnsToCheck) {
      const result = await client.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = 'services'
          AND column_name = $1
        )`,
        [column]
      )
      const exists = result.rows[0].exists
      if (exists) {
        console.log(`✅ Column 'services.${column}' exists`)
      } else {
        console.log(`❌ Column 'services.${column}' does not exist`)
      }
    }

    const allTablesExist = results.every(r => r.exists)
    if (allTablesExist) {
      console.log('\n✅ All tables and columns verified successfully!')
      console.log('\n✅ Migration completed successfully!')
    } else {
      console.log('\n⚠️  Some tables or columns are missing. Please check the errors above.')
    }

  } catch (error: any) {
    console.error('\n❌ Error running migration:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    if (error.hint) {
      console.error(`Hint: ${error.hint}`)
    }
    if (error.position) {
      console.error(`Position: ${error.position}`)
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
runMigration()
