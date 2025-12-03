import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

/**
 * Properly parse and execute SQL migration handling DO blocks
 */
function parseSQLStatements(sql: string): string[] {
  const statements: string[] = []
  let current = ''
  let inDoBlock = false
  let dollarQuote = ''
  let depth = 0

  for (let i = 0; i < sql.length; i++) {
    const char = sql[i]
    const nextChars = sql.substring(i, i + 10)

    // Check for DO $$ block start
    if (!inDoBlock && /^\s*DO\s+\$\$/.test(nextChars)) {
      inDoBlock = true
      dollarQuote = '$$'
      depth = 1
      current += 'DO $$'
      i += 4 // Skip 'DO $'
      continue
    }

    // Check for dollar quoting
    if (inDoBlock && sql.substring(i, i + 2) === '$$') {
      depth--
      current += '$$'
      i += 1
      if (depth === 0) {
        inDoBlock = false
        if (current.trim()) {
          statements.push(current.trim())
          current = ''
        }
      }
      continue
    }

    current += char

    // Check for semicolon outside DO blocks
    if (!inDoBlock && char === ';') {
      const trimmed = current.trim()
      if (trimmed && trimmed.length > 5 && !trimmed.match(/^--/)) {
        statements.push(trimmed)
        current = ''
      }
    }
  }

  // Add remaining
  if (current.trim() && current.trim().length > 5) {
    statements.push(current.trim())
  }

  return statements.filter(s => s.length > 5 && !s.match(/^--/))
}

async function executeMigrationProper() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  console.log('🚀 Executing Enterprise Database Refactor Migration\n')
  console.log('='.repeat(70))

  const sqlPath = join(process.cwd(), 'supabase/migrations/refactor-to-enterprise-db.sql')
  const fullSQL = readFileSync(sqlPath, 'utf-8')

  const statements = parseSQLStatements(fullSQL)
  console.log(`Parsed ${statements.length} SQL statements\n`)

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false, require: true },
    statement_timeout: 45000, // 45 seconds per statement
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')

    let successCount = 0
    let skipCount = 0
    let errorCount = 0

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      const preview = statement.substring(0, 50).replace(/\s+/g, ' ')

      try {
        await client.query(statement)
        successCount++
        if ((i + 1) % 3 === 0) {
          process.stdout.write(`\r   Progress: ${i + 1}/${statements.length}...`)
        }
      } catch (error: any) {
        const errorMsg = error.message.toLowerCase()
        // Skip expected errors
        if (errorMsg.includes('already exists') || 
            errorMsg.includes('does not exist') ||
            errorMsg.includes('duplicate') ||
            (errorMsg.includes('relation') && errorMsg.includes('already'))) {
          skipCount++
        } else {
          console.error(`\n❌ Statement ${i + 1} failed (${preview}...): ${error.message.split('\n')[0]}`)
          errorCount++
        }
      }
    }

    console.log('\n\n' + '='.repeat(70))
    console.log('MIGRATION SUMMARY')
    console.log('='.repeat(70))
    console.log(`✅ Successful: ${successCount}`)
    console.log(`⚠️  Skipped (expected): ${skipCount}`)
    console.log(`❌ Failed: ${errorCount}`)

    if (errorCount === 0) {
      console.log('\n✅ Migration completed successfully!')
      console.log('⏳ Waiting 30 seconds for PostgREST cache refresh...\n')
      await new Promise(resolve => setTimeout(resolve, 30000))

      // Verify using Supabase client
      console.log('Verifying migration...\n')
      await verifyMigration()
    } else {
      console.log('\n⚠️  Migration completed with errors. Please review above.')
    }

    await client.end()
    process.exit(errorCount === 0 ? 0 : 1)

  } catch (error: any) {
    console.error('\n❌ Connection failed:', error.message)
    try {
      await client.end()
    } catch {}
    process.exit(1)
  }
}

async function verifyMigration() {
  const supabase = createAdminClient()

  try {
    // Check if hosts table still exists
    const { data: hostsCheck } = await supabase
      .from('hosts')
      .select('id')
      .limit(1)

    // Check if customers table still exists
    const { data: customersCheck } = await supabase
      .from('customers')
      .select('id')
      .limit(1)

    // Check if images have user_id
    const { data: imagesWithUserId } = await supabase
      .from('images')
      .select('id, user_id')
      .not('user_id', 'is', null)
      .limit(1)

    console.log('Migration Status:')
    console.log(`   Hosts table removed: ${hostsCheck === null ? '✅ YES' : '❌ NO'}`)
    console.log(`   Customers table removed: ${customersCheck === null ? '✅ YES' : '❌ NO'}`)
    console.log(`   Images have user_id: ${imagesWithUserId && imagesWithUserId.length > 0 ? '✅ YES' : '❌ NO'}\n`)
  } catch (error: any) {
    console.log('⚠️  Verification error (may need more time for cache refresh):', error.message)
  }
}

executeMigrationProper().catch(console.error)

