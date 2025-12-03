/**
 * Check actual database state - use Supabase as source of truth
 * Queries the database directly to see what actually exists
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkDatabaseState() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔍 Checking actual database state...\n')
    console.log('='.repeat(60))
    
    // Check 1: Does user_id column exist in services table?
    console.log('\n1. Checking if user_id column exists in services table...')
    
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabasePassword = process.env.SUPABASE_PASSWORD
    
    if (supabaseUrl && supabasePassword) {
      // Use direct PostgreSQL connection to check schema
      const projectRef = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
      const dbHost = `db.${projectRef}.supabase.co`
      
      const client = new Client({
        host: dbHost,
        port: 5432,
        user: 'postgres',
        password: supabasePassword,
        database: 'postgres',
        ssl: {
          rejectUnauthorized: false,
          require: true,
        },
      })
      
      try {
        await client.connect()
        
        const columnCheck = await client.query(`
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
          AND table_name = 'services'
          AND column_name = 'user_id'
        `)
        
        if (columnCheck.rows.length > 0) {
          console.log('✅ user_id column EXISTS in services table')
          console.log(`   Type: ${columnCheck.rows[0].data_type}`)
          console.log(`   Nullable: ${columnCheck.rows[0].is_nullable}\n`)
        } else {
          console.log('❌ user_id column does NOT exist in services table\n')
        }
        
        // Check 2: How many services have user_id?
        if (columnCheck.rows.length > 0) {
          const statsCheck = await client.query(`
            SELECT 
              COUNT(*) as total,
              COUNT(user_id) as with_user_id,
              COUNT(*) - COUNT(user_id) as orphaned
            FROM services
          `)
          
          if (statsCheck.rows.length > 0) {
            const stats = statsCheck.rows[0]
            console.log('2. Current service statistics:')
            console.log(`   Total services: ${stats.total}`)
            console.log(`   Services with user_id: ${stats.with_user_id}`)
            console.log(`   Orphaned services: ${stats.orphaned}\n`)
          }
        }
        
        await client.end()
      } catch (dbError: any) {
        console.log('⚠️  Could not connect to database directly')
        console.log(`   Error: ${dbError.message}\n`)
        console.log('   Will use Supabase client instead...\n')
      }
    } else {
      console.log('⚠️  SUPABASE_PASSWORD not found, using Supabase client...\n')
    }
    
    // Fallback: Try using Supabase client
    console.log('3. Checking via Supabase client...')
    try {
      const { data, error } = await supabase
        .from('services')
        .select('id, user_id')
        .limit(1)
      
      if (error) {
        if (error.code === 'PGRST116' || error.message.includes('does not exist')) {
          console.log('❌ user_id column does NOT exist (confirmed via Supabase client)\n')
        } else {
          console.log(`⚠️  Error checking: ${error.message}\n`)
        }
      } else {
        console.log('✅ Can query user_id column (exists in schema)\n')
        
        // Get actual counts
        const { count: total } = await supabase
          .from('services')
          .select('*', { count: 'exact', head: true })
        
        const { count: withUserId } = await supabase
          .from('services')
          .select('*', { count: 'exact', head: true })
          .not('user_id', 'is', null)
        
        console.log('4. Service statistics:')
        console.log(`   Total services: ${total || 0}`)
        console.log(`   Services with user_id: ${withUserId || 0}`)
        console.log(`   Orphaned services: ${(total || 0) - (withUserId || 0)}\n`)
      }
    } catch (error: any) {
      console.log(`⚠️  Error: ${error.message}\n`)
    }
    
    console.log('='.repeat(60))
    console.log('\n✅ Database state check complete\n')
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkDatabaseState()

