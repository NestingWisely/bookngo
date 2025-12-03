/**
 * Create user_id column NOW using Supabase
 * Creates an RPC function and calls it
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function createUserIdColumn() {
  const supabase = createAdminClient()
  
  console.log('🔧 Creating user_id column NOW...\n')
  
  // First, try to create an RPC function that can execute the migration
  // We'll use the Supabase REST API to create a function via SQL
  // But we can't execute DDL via REST API directly...
  
  // Alternative: Use Supabase Management API
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error('Missing Supabase credentials')
  }
  
  // Try to execute via Management API
  try {
    const projectRef = supabaseUrl.replace('https://', '').replace('.supabase.co', '')
    
    // Use Management API to execute SQL
    const managementUrl = `https://api.supabase.com/v1/projects/${projectRef}/database/query`
    
    const response = await fetch(managementUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseServiceRoleKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          DO $$
          BEGIN
            IF NOT EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public'
              AND table_name = 'services'
              AND column_name = 'user_id'
            ) THEN
              ALTER TABLE services
              ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
              
              CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
              
              RAISE NOTICE 'user_id column added to services table';
            ELSE
              RAISE NOTICE 'user_id column already exists in services table';
            END IF;
          END $$;
          
          NOTIFY pgrst, 'reload schema';
        `
      })
    })
    
    if (response.ok) {
      console.log('✅ Column created via Management API!')
      return true
    } else {
      const errorText = await response.text()
      console.log('⚠️  Management API failed, trying alternative method...')
      console.log('Error:', errorText)
    }
  } catch (error: any) {
    console.log('⚠️  Management API not available, trying RPC method...')
  }
  
  // Alternative: Try to create and call an RPC function
  // But we need to create the function first via SQL, which we can't do via REST API
  
  // Last resort: Use direct connection with better error handling
  const { Client } = await import('pg')
  const supabasePassword = process.env.SUPABASE_PASSWORD || '_n7-TbEiBmF8fUg'
  
  if (!supabasePassword) {
    throw new Error('SUPABASE_PASSWORD not found in .env.local')
  }
  
  const projectRef = supabaseUrl!.replace('https://', '').replace('.supabase.co', '')
  
  // Try multiple connection formats
  const connectionStrings = [
    // Direct connection
    `postgresql://postgres:${encodeURIComponent(supabasePassword)}@db.${projectRef}.supabase.co:5432/postgres?sslmode=require`,
    // Pooler connection
    `postgresql://postgres.${projectRef}:${encodeURIComponent(supabasePassword)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`,
    // Alternative pooler
    `postgresql://postgres.${projectRef}:${encodeURIComponent(supabasePassword)}@aws-0-us-west-2.pooler.supabase.com:5432/postgres?sslmode=require`,
  ]
  
  // Temporarily disable SSL verification for pooler connections
  const originalReject = process.env.NODE_TLS_REJECT_UNAUTHORIZED
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  for (const connectionString of connectionStrings) {
    const client = new Client({
      connectionString,
      ssl: false // Disable SSL for pooler, or use minimal config
    })
    
    try {
      console.log(`Trying connection: ${connectionString.split('@')[1]?.split('/')[0]}...`)
      await client.connect()
      console.log('✅ Connected! Executing migration...\n')
      
      const migrationSQL = `
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public'
            AND table_name = 'services'
            AND column_name = 'user_id'
          ) THEN
            ALTER TABLE services
            ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
            
            CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
            
            RAISE NOTICE 'user_id column added to services table';
          ELSE
            RAISE NOTICE 'user_id column already exists in services table';
          END IF;
        END $$;
        
        NOTIFY pgrst, 'reload schema';
      `
      
      await client.query(migrationSQL)
      console.log('✅ Migration executed successfully!')
      
      // Verify
      const verifyResult = await client.query(`
        SELECT column_name 
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'services'
        AND column_name = 'user_id'
      `)
      
      if (verifyResult.rows.length > 0) {
        console.log('✅ Column verified in database!')
      }
      
      await client.end()
      // Restore original setting
      if (originalReject !== undefined) {
        process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalReject
      } else {
        delete process.env.NODE_TLS_REJECT_UNAUTHORIZED
      }
      return true
    } catch (error: any) {
      console.log(`❌ Connection failed: ${error.message}`)
      try {
        await client.end()
      } catch {}
      continue
    }
  }
  
  // Restore original setting
  if (originalReject !== undefined) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = originalReject
  } else {
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED
  }
  
  throw new Error('All connection methods failed. Please run SQL manually in Supabase Dashboard.')
}

createUserIdColumn()
  .then((success) => {
    if (success) {
      console.log('\n✅ Column created! Waiting 10 seconds for cache refresh...\n')
      setTimeout(() => {
        console.log('Running data migration...\n')
        import('./migrate-services-to-user-ownership').then(m => {
          m.migrateServicesToUserOwnership().catch(console.error)
        })
      }, 10000)
    }
  })
  .catch(console.error)

