import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function analyzeDuplication() {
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
    console.log('🔍 Analyzing data duplication across tables...\n')
    console.log('='.repeat(70))

    // Get all tables
    const { rows: tables } = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `)

    // Check for duplicate data patterns
    const issues: Array<{table: string, issue: string, details: string}> = []

    // 1. Check for computed fields that might be duplicated
    console.log('\n📊 Checking for computed/denormalized fields...\n')

    // Check services table for computed fields
    const { rows: servicesColumns } = await client.query(`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'services'
      AND column_name IN ('rating', 'review_count')
    `)

    if (servicesColumns.length > 0) {
      // Check if rating/review_count matches actual reviews
      const { rows: serviceStats } = await client.query(`
        SELECT 
          s.id,
          s.title,
          s.rating as db_rating,
          s.review_count as db_review_count,
          COUNT(r.id) as actual_review_count,
          ROUND(AVG(r.rating)::NUMERIC, 2) as calculated_rating
        FROM services s
        LEFT JOIN reviews r ON s.id = r.service_id
        GROUP BY s.id, s.title, s.rating, s.review_count
        HAVING 
          s.review_count != COUNT(r.id) 
          OR ABS(COALESCE(s.rating, 0) - COALESCE(ROUND(AVG(r.rating)::NUMERIC, 2), 0)) > 0.01
        LIMIT 5
      `)

      if (serviceStats.length > 0) {
        issues.push({
          table: 'services',
          issue: 'Computed fields (rating, review_count) may be out of sync',
          details: `${serviceStats.length} services with mismatched stats`
        })
        console.log('   ⚠️  services: rating/review_count are computed fields (should be auto-maintained)')
      } else {
        console.log('   ✅ services: rating/review_count are properly maintained')
      }
    }

    // Check categories table for computed count
    const { rows: categoryStats } = await client.query(`
      SELECT 
        c.id,
        c.name,
        c.count as db_count,
        COUNT(s.id) as actual_count
      FROM categories c
      LEFT JOIN services s ON c.id = s.category_id
      GROUP BY c.id, c.name, c.count
      HAVING c.count != COUNT(s.id)
      LIMIT 5
    `)

    if (categoryStats.length > 0) {
      issues.push({
        table: 'categories',
        issue: 'Computed field (count) may be out of sync',
        details: `${categoryStats.length} categories with mismatched counts`
      })
      console.log('   ⚠️  categories: count is computed field (should be auto-maintained)')
    } else {
      console.log('   ✅ categories: count is properly maintained')
    }

    // 2. Check for duplicate user data
    console.log('\n📊 Checking for duplicate user data...\n')

    // Check if users table duplicates auth.users data
    const { rows: userColumns } = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name IN ('email', 'created_at')
    `)

    if (userColumns.length > 0) {
      console.log('   ⚠️  users: May duplicate auth.users data (email, created_at)')
      issues.push({
        table: 'users',
        issue: 'May duplicate auth.users data',
        details: 'Check if email/created_at should come from auth.users only'
      })
    }

    // 3. Check for redundant text fields that should reference other tables
    console.log('\n📊 Checking for redundant text fields...\n')

    // Check reviews for author name duplication
    const { rows: reviewColumns } = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'reviews'
      AND column_name IN ('author', 'author_location')
    `)

    if (reviewColumns.length > 0) {
      console.log('   ⚠️  reviews: author/author_location may duplicate users table data')
      issues.push({
        table: 'reviews',
        issue: 'author/author_location may duplicate users data',
        details: 'Should reference users table via user_id instead'
      })
    }

    // 4. Check for JSONB columns that might duplicate relational data
    console.log('\n📊 Checking for JSONB columns...\n')

    const { rows: jsonbColumns } = await client.query(`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND data_type = 'jsonb'
      ORDER BY table_name, column_name
    `)

    if (jsonbColumns.length > 0) {
      console.log('   Found JSONB columns:')
      jsonbColumns.forEach((col: any) => {
        console.log(`      - ${col.table_name}.${col.column_name}`)
        issues.push({
          table: col.table_name,
          issue: 'JSONB column may duplicate relational data',
          details: `Consider normalizing ${col.column_name} into separate tables`
        })
      })
    } else {
      console.log('   ✅ No JSONB columns found')
    }

    // 5. Check for redundant foreign key data
    console.log('\n📊 Checking for redundant foreign key data...\n')

    // Check if service_packages duplicate service data
    const { rows: packageColumns } = await client.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'service_packages'
      AND column_name IN ('name', 'description')
    `)

    if (packageColumns.length > 0) {
      console.log('   ✅ service_packages: Has own name/description (not duplicating services)')
    }

    // 6. Check for duplicate indexes on same columns
    console.log('\n📊 Checking for duplicate indexes...\n')

    const { rows: duplicateIndexes } = await client.query(`
      SELECT 
        tablename,
        indexname,
        indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
      AND indexname LIKE '%_idx' OR indexname LIKE '%_index'
      GROUP BY tablename, indexname, indexdef
      HAVING COUNT(*) > 1
    `)

    if (duplicateIndexes.length > 0) {
      console.log('   ⚠️  Found potential duplicate indexes')
      issues.push({
        table: 'multiple',
        issue: 'Duplicate indexes',
        details: 'Some indexes may be redundant'
      })
    } else {
      console.log('   ✅ No duplicate indexes found')
    }

    // Summary
    console.log('\n' + '='.repeat(70))
    console.log('\n📋 Summary of Issues:\n')

    if (issues.length === 0) {
      console.log('   ✅ No data duplication issues found!')
      console.log('   All tables appear to be single source of truth for their data.')
    } else {
      console.log(`   Found ${issues.length} potential issues:\n`)
      issues.forEach((issue, idx) => {
        console.log(`   ${idx + 1}. ${issue.table}: ${issue.issue}`)
        console.log(`      ${issue.details}\n`)
      })
    }

    // Check each table's purpose
    console.log('\n📊 Table Purposes (Single Source of Truth):\n')
    const tablePurposes = [
      { table: 'images', purpose: 'All image URLs and metadata' },
      { table: 'users', purpose: 'User profile data (linked to auth.users)' },
      { table: 'profiles', purpose: 'Extended user profile data' },
      { table: 'categories', purpose: 'Category definitions and metadata' },
      { table: 'services', purpose: 'Service listings (references categories, users, images)' },
      { table: 'service_packages', purpose: 'Service package options (references services)' },
      { table: 'service_portfolio_images', purpose: 'Service portfolio images (references services, images)' },
      { table: 'reviews', purpose: 'Review data (references services, users, images)' },
      { table: 'qualifications', purpose: 'User qualifications (references users)' },
      { table: 'conversations', purpose: 'Conversation metadata (references users)' },
      { table: 'messages', purpose: 'Message content (references conversations, users)' },
      { table: 'user_verifications', purpose: 'User verification badges (references users)' },
    ]

    tablePurposes.forEach(({ table, purpose }) => {
      const exists = tables.some((t: any) => t.table_name === table)
      if (exists) {
        console.log(`   ✅ ${table}: ${purpose}`)
      }
    })

    await client.end()
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    process.exit(1)
  }
}

analyzeDuplication().catch(console.error)



