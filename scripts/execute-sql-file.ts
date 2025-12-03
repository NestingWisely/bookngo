import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function executeSQLFile() {
  const sqlFile = process.argv[2]
  
  if (!sqlFile) {
    console.error('❌ Please provide SQL file path')
    console.error('Usage: npx tsx scripts/execute-sql-file.ts <path-to-sql-file>')
    process.exit(1)
  }

  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  console.log(`🚀 Executing SQL Migration: ${sqlFile}\n`)
  console.log('='.repeat(70))
  console.log('⚠️  This may take several minutes. Please wait...\n')

  const sqlPath = join(process.cwd(), sqlFile)
  const fullSQL = readFileSync(sqlPath, 'utf-8')

  // Set environment variable to handle SSL certificate issues
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  const client = new Client({
    connectionString,
    ssl: { 
      rejectUnauthorized: false 
    },
    statement_timeout: 1800000, // 30 minutes for large migrations
    query_timeout: 1800000,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('Executing SQL (this may take a while)...\n')

    // Set up notice handler to show progress from RAISE NOTICE statements
    client.on('notice', (msg) => {
      console.log(`   ${msg.message}`)
    })
    
    try {
      await client.query(fullSQL)
      console.log('\n✅ SQL executed successfully!\n')
      
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      console.log('✅ Migration completed successfully!')
      
    } catch (error: any) {
      console.error('❌ SQL execution failed:', error.message)
      if (error.position) {
        console.error(`   Error at position: ${error.position}`)
      }
      throw error
    } finally {
      await client.end()
    }
  } catch (error: any) {
    console.error('❌ Connection error:', error.message)
    process.exit(1)
  }
}

executeSQLFile()

