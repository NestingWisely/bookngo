/**
 * Script to run the customers table migration
 * This creates the customers table and adds customer_id to reviews table
 * 
 * Usage: npx tsx scripts/run-customers-migration.ts
 */

import { join } from 'path'
import { readFileSync } from 'fs'
import * as dotenv from 'dotenv'
import { Client } from 'pg'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function runCustomersMigration() {
  let client: Client | null = null
  
  try {
    // Get database connection string from environment variables
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabasePassword = process.env.SUPABASE_PASSWORD
    
    if (!supabaseUrl || !supabasePassword) {
      console.error('Error: Missing Supabase environment variables.')
      console.error('Please check your .env.local file for:')
      console.error('  - NEXT_PUBLIC_SUPABASE_URL')
      console.error('  - SUPABASE_PASSWORD')
      process.exit(1)
    }
    
    // Extract database connection details from Supabase URL
    // Format: https://[project-ref].supabase.co
    const urlMatch = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)
    if (!urlMatch) {
      console.error('Error: Invalid Supabase URL format')
      process.exit(1)
    }
    
    const projectRef = urlMatch[1]
    const dbHost = `db.${projectRef}.supabase.co`
    const dbPort = 5432
    const dbUser = 'postgres'
    const dbPassword = supabasePassword
    const dbName = 'postgres'
    
    console.log('🚀 Starting customers table migration...\n')
    console.log(`📊 Connecting to database: ${dbHost}\n`)
    
    // Create PostgreSQL client
    client = new Client({
      host: dbHost,
      port: dbPort,
      user: dbUser,
      password: dbPassword,
      database: dbName,
      ssl: {
        rejectUnauthorized: false,
        require: true
      }
    })
    
    // Connect to database
    await client.connect()
    console.log('✅ Connected to database\n')
    
    // Read migration file
    const migrationPath = join(process.cwd(), 'supabase', 'migrations', 'add-customers-table.sql')
    console.log(`📄 Reading migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')
    
    // Execute migration
    console.log('🔄 Executing migration...\n')
    await client.query(migrationSQL)
    
    console.log('✅ Migration executed successfully!\n')
    
    // Verify migration
    console.log('🔍 Verifying migration...\n')
    
    // Check if customers table exists
    const customersTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'customers'
      );
    `)
    
    if (customersTableCheck.rows[0].exists) {
      console.log('✅ Customers table exists\n')
    } else {
      console.error('❌ Customers table does not exist\n')
      process.exit(1)
    }
    
    // Check if customer_id column exists in reviews table
    const customerIdColumnCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'reviews' 
        AND column_name = 'customer_id'
      );
    `)
    
    if (customerIdColumnCheck.rows[0].exists) {
      console.log('✅ customer_id column exists in reviews table\n')
    } else {
      console.error('❌ customer_id column does not exist in reviews table\n')
      process.exit(1)
    }
    
    // Check indexes
    const indexesCheck = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      AND (indexname LIKE 'idx_customers%' OR indexname LIKE 'idx_reviews_customer_id');
    `)
    
    console.log(`✅ Found ${indexesCheck.rows.length} indexes:\n`)
    indexesCheck.rows.forEach((row) => {
      console.log(`   - ${row.indexname}`)
    })
    
    console.log('\n' + '='.repeat(60))
    console.log('✅ CUSTOMERS TABLE MIGRATION COMPLETED SUCCESSFULLY!')
    console.log('='.repeat(60) + '\n')
    
  } catch (error: any) {
    console.error('\n❌ Error running migration:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    console.error('\nStack trace:', error.stack)
    process.exit(1)
  } finally {
    // Close database connection
    if (client) {
      await client.end()
      console.log('✅ Database connection closed\n')
    }
  }
}

// Run the migration
runCustomersMigration()

