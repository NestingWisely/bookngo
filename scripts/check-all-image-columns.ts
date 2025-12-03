import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function checkImageColumns() {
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
  })

  try {
    await client.connect()
    console.log('✅ Connected to Supabase\n')

    // Find all columns that might contain image data
    const { rows: imageColumns } = await client.query(`
      SELECT 
        table_name,
        column_name,
        data_type,
        is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND (
        column_name ILIKE '%image%' OR
        column_name ILIKE '%avatar%' OR
        column_name ILIKE '%photo%' OR
        column_name ILIKE '%picture%' OR
        column_name ILIKE '%img%'
      )
      ORDER BY table_name, column_name
    `)

    console.log('📊 Image-Related Columns Found:\n')
    console.log('='.repeat(70))

    const tablesWithImages = new Map<string, any[]>()

    for (const col of imageColumns) {
      if (!tablesWithImages.has(col.table_name)) {
        tablesWithImages.set(col.table_name, [])
      }
      tablesWithImages.get(col.table_name)!.push(col)
    }

    // Check for foreign keys to images table
    const { rows: imageForeignKeys } = await client.query(`
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND ccu.table_name = 'images'
    `)

    console.log('\n📋 Tables with Image Columns:')
    for (const [table, cols] of tablesWithImages.entries()) {
      console.log(`\n   ${table}:`)
      for (const col of cols) {
        const isForeignKey = imageForeignKeys.some(
          (fk: any) => fk.table_name === table && fk.column_name === col.column_name
        )
        const fkStatus = isForeignKey ? '✅ (FK to images)' : '⚠️  (Direct URL/text)'
        console.log(`      - ${col.column_name} (${col.data_type}) ${fkStatus}`)
      }
    }

    // Count rows with image data
    console.log('\n📊 Data Counts:\n')
    for (const [table, cols] of tablesWithImages.entries()) {
      for (const col of cols) {
        const isForeignKey = imageForeignKeys.some(
          (fk: any) => fk.table_name === table && fk.column_name === col.column_name
        )
        
        if (!isForeignKey && col.data_type === 'text' || col.data_type === 'character varying') {
          // Count non-null values
          const { rows: countRows } = await client.query(`
            SELECT COUNT(*) as count
            FROM ${table}
            WHERE ${col.column_name} IS NOT NULL
            AND ${col.column_name} != ''
          `)
          const count = countRows[0]?.count || 0
          if (count > 0) {
            console.log(`   ${table}.${col.column_name}: ${count} rows with data`)
          }
        }
      }
    }

    // Check images table
    const { rows: imageCount } = await client.query(`
      SELECT COUNT(*) as count FROM images
    `)
    console.log(`\n   images table: ${imageCount[0]?.count || 0} total images`)

    console.log('\n' + '='.repeat(70))
    console.log('\n🔍 Summary:')
    console.log(`   Tables with image columns: ${tablesWithImages.size}`)
    console.log(`   Total image-related columns: ${imageColumns.length}`)
    console.log(`   Foreign keys to images table: ${imageForeignKeys.length}`)
    
    const directImageColumns = imageColumns.filter(col => {
      const isFK = imageForeignKeys.some(
        (fk: any) => fk.table_name === col.table_name && fk.column_name === col.column_name
      )
      return !isFK && (col.data_type === 'text' || col.data_type === 'character varying')
    })
    
    if (directImageColumns.length > 0) {
      console.log(`\n⚠️  Tables with direct image URLs (need migration):`)
      directImageColumns.forEach(col => {
        console.log(`   - ${col.table_name}.${col.column_name}`)
      })
    } else {
      console.log(`\n✅ All image data uses images table (single source of truth)`)
    }

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

checkImageColumns().catch(console.error)

