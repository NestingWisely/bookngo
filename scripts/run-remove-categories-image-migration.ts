import dotenv from 'dotenv'
import { join } from 'path'
import { readFileSync } from 'fs'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function runMigration() {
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
    console.log('🗑️  REMOVING LEGACY IMAGE COLUMN FROM CATEGORIES TABLE\n')

    // Check if column exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'categories' 
      AND column_name = 'image'
    `)

    if (checkColumn.rows.length === 0) {
      console.log('✅ Image column does not exist - already removed or never existed')
      await client.end()
      process.exit(0)
    }

    console.log('⚠️  Image column found. Dropping it...\n')

    // Drop the column
    await client.query(`
      ALTER TABLE categories DROP COLUMN IF EXISTS image;
    `)

    console.log('✅ Successfully dropped image column from categories table\n')

    // Verify the column was dropped
    const verifyColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = 'categories' 
      AND column_name = 'image'
    `)

    if (verifyColumn.rows.length > 0) {
      console.error('❌ ERROR: Image column still exists after drop operation')
      await client.end()
      process.exit(1)
    }

    console.log('✅ Verification passed: image column successfully removed\n')
    console.log('='.repeat(70))
    console.log('✅ Migration complete! Categories table now only uses image_id\n')

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    await client.end()
    process.exit(1)
  }
}

runMigration()

