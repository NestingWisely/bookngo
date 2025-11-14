/**
 * Script to check current Supabase schema
 * This is a read-only operation to check existing tables
 * 
 * Usage: npx tsx scripts/query-schema.ts
 * 
 * Note: This script checks if tables exist by attempting to query them.
 * For detailed schema information, use the Supabase dashboard SQL editor.
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

interface TableCheck {
  tableName: string
  exists: boolean
  error?: string
}

async function querySchema() {
  try {
    const supabase = createAdminClient()

    console.log('Checking Supabase schema...\n')
    console.log('Note: This script checks if tables exist by querying them.\n')

    const tablesToCheck = [
      'categories',
      'services',
      'hosts',
      'service_packages',
      'qualifications',
      'reviews',
      'images',
      'users',
      'profiles',
      'service_portfolio_images',
      'customers',
    ]

    const results: TableCheck[] = []

    // Check each table
    for (const tableName of tablesToCheck) {
      try {
        const { error } = await supabase
          .from(tableName)
          .select('*')
          .limit(0)

        if (error) {
          results.push({
            tableName,
            exists: false,
            error: error.message,
          })
        } else {
          results.push({
            tableName,
            exists: true,
          })
        }
      } catch (error: any) {
        results.push({
          tableName,
          exists: false,
          error: error.message || 'Unknown error',
        })
      }
    }

    // Display results
    console.log('=== Schema Check Results ===\n')
    results.forEach((result) => {
      if (result.exists) {
        console.log(`✅ ${result.tableName}: Exists`)
      } else {
        console.log(`❌ ${result.tableName}: Does not exist`)
        if (result.error) {
          console.log(`   Error: ${result.error}`)
        }
      }
    })

    const existingTables = results.filter((r) => r.exists)
    const missingTables = results.filter((r) => !r.exists)

    console.log(`\n=== Summary ===`)
    console.log(`Existing tables: ${existingTables.length}/${results.length}`)
    console.log(`Missing tables: ${missingTables.length}/${results.length}`)

    if (missingTables.length > 0) {
      console.log(`\n⚠️  Missing tables:`)
      missingTables.forEach((table) => {
        console.log(`   - ${table.tableName}`)
      })
      console.log(
        `\n💡 Run the migration script (supabase/migrations/extend-schema.sql) to create missing tables.`
      )
    } else {
      console.log(`\n✅ All tables exist!`)
    }

    console.log('\n\nSchema check complete!')
  } catch (error: any) {
    console.error('Error checking schema:', error.message || error)
    process.exit(1)
  }
}

// Run the script
querySchema()

