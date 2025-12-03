import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function runMigrationDirect() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_PASSWORD')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const dbHost = `db.${projectRef}.supabase.co`

  // Read SQL migration
  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  const sqlMigration = readFileSync(sqlPath, 'utf-8')

  console.log('🚀 Running Enterprise Database Refactor Migration\n')
  console.log('='.repeat(70))

  // Try different connection methods
  const connectionStrings = [
    `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`,
    `postgresql://postgres:${encodeURIComponent(SUPABASE_PASSWORD)}@${dbHost}:5432/postgres?sslmode=require`,
  ]

  let client: Client | null = null

  for (const connectionString of connectionStrings) {
    try {
      console.log(`\nTrying connection: ${connectionString.split('@')[1]?.split('/')[0]}...`)
      
      client = new Client({
        connectionString,
        ssl: {
          rejectUnauthorized: false,
          require: true
        }
      })

      await client.connect()
      console.log('✅ Connected successfully!\n')

      console.log('Executing migration SQL...\n')
      await client.query(sqlMigration)
      
      console.log('✅ Migration executed successfully!\n')
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      // Verify migration
      console.log('Verifying migration...\n')
      
      // Check if hosts table exists
      const hostsCheck = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'hosts'
        );
      `)
      
      // Check if customers table exists
      const customersCheck = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = 'customers'
        );
      `)
      
      // Check images with user_id
      const imagesCheck = await client.query(`
        SELECT COUNT(*) as count 
        FROM images 
        WHERE user_id IS NOT NULL
        LIMIT 1;
      `)
      
      console.log('Migration Status:')
      console.log(`   Hosts table removed: ${!hostsCheck.rows[0].exists ? '✅ YES' : '❌ NO'}`)
      console.log(`   Customers table removed: ${!customersCheck.rows[0].exists ? '✅ YES' : '❌ NO'}`)
      console.log(`   Images have user_id: ${parseInt(imagesCheck.rows[0].count) > 0 ? '✅ YES' : '❌ NO'}\n`)
      
      if (!hostsCheck.rows[0].exists && !customersCheck.rows[0].exists) {
        console.log('✅ Migration completed successfully!\n')
      } else {
        console.log('⚠️  Migration may not be complete. Please verify manually.\n')
      }

      await client.end()
      process.exit(0)
      
    } catch (error: any) {
      console.log(`❌ Connection failed: ${error.message}\n`)
      if (client) {
        try {
          await client.end()
        } catch {}
      }
      continue
    }
  }

  // If all connections failed, provide manual instructions
  console.log('❌ All connection attempts failed\n')
  console.log('='.repeat(70))
  console.log('MANUAL MIGRATION REQUIRED')
  console.log('='.repeat(70))
  console.log('\n1. Go to: https://supabase.com/dashboard')
  console.log('2. Select your project')
  console.log('3. Navigate to: SQL Editor')
  console.log('4. Copy and paste the SQL from:')
  console.log(`   ${sqlPath}`)
  console.log('5. Click "Run" to execute')
  console.log('6. Wait 10-30 seconds for cache refresh')
  console.log('7. Run verification: npx tsx scripts/refactor-to-enterprise-db.ts\n')
  process.exit(1)
}

runMigrationDirect().catch(console.error)

