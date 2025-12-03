import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function executeSQLWithProgress() {
  const sqlFile = process.argv[2]
  
  if (!sqlFile) {
    console.error('❌ Please provide SQL file path')
    console.error('Usage: npx tsx scripts/execute-sql-with-progress.ts <path-to-sql-file>')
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
  console.log('⚠️  This may take several minutes. Progress updates will be shown.\n')

  const sqlPath = join(process.cwd(), sqlFile)
  let fullSQL = readFileSync(sqlPath, 'utf-8')

  // Replace RAISE NOTICE with console.log equivalent
  // We'll capture notices from PostgreSQL
  const client = new Client({
    connectionString,
    ssl: { 
      rejectUnauthorized: false,
      require: true 
    },
    statement_timeout: 1800000, // 30 minutes
    query_timeout: 1800000,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('Executing SQL (this may take a while)...\n')
    console.log('📊 Progress updates:\n')

    // Set up notice handler to show progress
    client.on('notice', (msg) => {
      console.log(`   ${msg.message}`)
    })

    const startTime = Date.now()

    try {
      await client.query(fullSQL)
      const duration = ((Date.now() - startTime) / 1000).toFixed(2)
      console.log(`\n✅ SQL executed successfully in ${duration} seconds!\n`)
      
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      console.log('✅ Migration completed successfully!')
      
    } catch (error: any) {
      console.error('\n❌ SQL execution failed:', error.message)
      if (error.position) {
        console.error(`   Error at position: ${error.position}`)
      }
      if (error.detail) {
        console.error(`   Detail: ${error.detail}`)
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

executeSQLWithProgress()

