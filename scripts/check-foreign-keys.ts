import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkForeignKeys() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    console.error('❌ Missing required environment variables')
    process.exit(1)
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'
  
  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 0,
    query_timeout: 0,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database\n')
    console.log('='.repeat(70))
    console.log('🔍 CHECKING FOREIGN KEY RELATIONSHIPS\n')

    // Check foreign keys for services table
    const fkQuery = await client.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = 'services'
      ORDER BY tc.table_name, kcu.column_name
    `)

    console.log('📋 Foreign Keys for SERVICES table:\n')
    for (const row of fkQuery.rows) {
      console.log(`  ${row.column_name} → ${row.foreign_table_name}.${row.foreign_column_name}`)
      console.log(`    Constraint: ${row.constraint_name}\n`)
    }

    // Check foreign keys for other related tables
    const relatedTables = ['categories', 'images', 'users']
    for (const table of relatedTables) {
      const tableFkQuery = await client.query(`
        SELECT
          tc.table_name,
          kcu.column_name,
          ccu.table_name AS foreign_table_name,
          ccu.column_name AS foreign_column_name,
          tc.constraint_name
        FROM information_schema.table_constraints AS tc
        JOIN information_schema.key_column_usage AS kcu
          ON tc.constraint_name = kcu.constraint_name
          AND tc.table_schema = kcu.table_schema
        JOIN information_schema.constraint_column_usage AS ccu
          ON ccu.constraint_name = tc.constraint_name
          AND ccu.table_schema = tc.table_schema
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND tc.table_schema = 'public'
          AND tc.table_name = $1
        ORDER BY tc.table_name, kcu.column_name
      `, [table])

      if (tableFkQuery.rows.length > 0) {
        console.log(`📋 Foreign Keys for ${table.toUpperCase()} table:\n`)
        for (const row of tableFkQuery.rows) {
          console.log(`  ${row.column_name} → ${row.foreign_table_name}.${row.foreign_column_name}`)
          console.log(`    Constraint: ${row.constraint_name}\n`)
        }
      }
    }

    // Check if images table has relationship back to services
    const imagesFkQuery = await client.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        tc.constraint_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND (tc.table_name = 'images' OR ccu.table_name = 'images')
      ORDER BY tc.table_name, kcu.column_name
    `)

    if (imagesFkQuery.rows.length > 0) {
      console.log('📋 Foreign Keys involving IMAGES table:\n')
      for (const row of imagesFkQuery.rows) {
        console.log(`  ${row.table_name}.${row.column_name} → ${row.foreign_table_name}.${row.foreign_column_name}`)
        console.log(`    Constraint: ${row.constraint_name}\n`)
      }
    }

    console.log('='.repeat(70))
    console.log('✅ Foreign key check complete\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

checkForeignKeys()

