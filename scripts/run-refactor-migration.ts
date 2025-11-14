/**
 * Script to run the users and images refactoring migration
 * This creates images, users, and profiles tables
 * And refactors all existing tables to use image_id foreign keys
 * 
 * Usage: npx tsx scripts/run-refactor-migration.ts
 */

import { join } from 'path'
import { readFileSync } from 'fs'
import * as dotenv from 'dotenv'
import { Client } from 'pg'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function runRefactorMigration() {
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
    
    console.log('🚀 Starting users and images refactoring migration...\n')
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
    const migrationPath = join(process.cwd(), 'supabase', 'migrations', 'refactor-users-images.sql')
    console.log(`📄 Reading migration file: ${migrationPath}\n`)
    
    const migrationSQL = readFileSync(migrationPath, 'utf-8')
    
    // Execute migration
    console.log('🔄 Executing migration...\n')
    await client.query(migrationSQL)
    
    console.log('✅ Migration executed successfully!\n')
    
    // Verify migration
    console.log('🔍 Verifying migration...\n')
    
    // Check if images table exists
    const imagesTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'images'
      );
    `)
    
    if (imagesTableCheck.rows[0].exists) {
      console.log('✅ Images table exists\n')
    } else {
      console.error('❌ Images table does not exist\n')
      process.exit(1)
    }
    
    // Check if users table exists
    const usersTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `)
    
    if (usersTableCheck.rows[0].exists) {
      console.log('✅ Users table exists\n')
    } else {
      console.error('❌ Users table does not exist\n')
      process.exit(1)
    }
    
    // Check if profiles table exists
    const profilesTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'profiles'
      );
    `)
    
    if (profilesTableCheck.rows[0].exists) {
      console.log('✅ Profiles table exists\n')
    } else {
      console.error('❌ Profiles table does not exist\n')
      process.exit(1)
    }
    
    // Check image_id columns
    const imageIdColumns = [
      { table: 'categories', column: 'image_id' },
      { table: 'services', column: 'image_id' },
      { table: 'hosts', column: 'avatar_image_id' },
      { table: 'service_packages', column: 'image_id' },
      { table: 'reviews', column: 'author_avatar_image_id' },
      { table: 'reviews', column: 'user_id' },
    ]
    
    console.log('✅ Checking image_id columns...\n')
    for (const { table, column } of imageIdColumns) {
      const columnCheck = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = $1 
          AND column_name = $2
        );
      `, [table, column])
      
      if (columnCheck.rows[0].exists) {
        console.log(`   ✅ ${table}.${column} exists`)
      } else {
        console.error(`   ❌ ${table}.${column} does not exist`)
      }
    }
    
    // Check service_portfolio_images table
    const portfolioImagesTableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'service_portfolio_images'
      );
    `)
    
    if (portfolioImagesTableCheck.rows[0].exists) {
      console.log('\n✅ service_portfolio_images table exists\n')
    } else {
      console.error('\n❌ service_portfolio_images table does not exist\n')
      process.exit(1)
    }
    
    // Get image count
    const imageCountResult = await client.query(`
      SELECT COUNT(*) as count FROM images;
    `)
    const imageCount = imageCountResult.rows[0].count
    
    console.log(`📊 Migration Statistics:`)
    console.log(`   Images migrated: ${imageCount}`)
    
    console.log('\n' + '='.repeat(60))
    console.log('✅ USERS AND IMAGES REFACTORING MIGRATION COMPLETED SUCCESSFULLY!')
    console.log('='.repeat(60) + '\n')
    console.log('⚠️  Note: Old image columns are still present for backward compatibility')
    console.log('   They can be dropped after verifying the migration')
    console.log('   Update the migration file to uncomment DROP COLUMN statements\n')
    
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
runRefactorMigration()

