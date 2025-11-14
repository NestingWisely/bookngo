import { Client } from 'pg'
import * as dotenv from 'dotenv'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
  console.error('Error: Missing required environment variables')
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_PASSWORD')
  process.exit(1)
}

// Extract database connection details from Supabase URL
// Format: https://[project-ref].supabase.co
const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
const dbHost = `db.${projectRef}.supabase.co`
const dbPort = 5432
const dbUser = 'postgres'
const dbName = 'postgres'

async function runMigration() {
  const client = new Client({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: SUPABASE_PASSWORD,
    database: dbName,
    ssl: {
      rejectUnauthorized: false,
      require: true,
    },
  })

  try {
    console.log('🔌 Connecting to Supabase database...')
    await client.connect()
    console.log('✅ Connected to database\n')

    // Read and execute trigger migration
    console.log('📄 Reading auth trigger migration...')
    const triggerMigration = readFileSync(
      join(process.cwd(), 'supabase/migrations/add-auth-trigger.sql'),
      'utf-8'
    )

    console.log('🚀 Executing auth trigger migration...')
    await client.query(triggerMigration)
    console.log('✅ Auth trigger migration completed successfully!\n')

    // Read and execute sync existing users migration
    console.log('📄 Reading sync existing users migration...')
    const syncMigration = readFileSync(
      join(process.cwd(), 'supabase/migrations/sync-existing-users.sql'),
      'utf-8'
    )

    console.log('🚀 Syncing existing users...')
    await client.query(syncMigration)
    console.log('✅ Existing users sync completed successfully!\n')

    // Verify trigger exists
    console.log('🔍 Verifying trigger setup...')
    const triggerCheck = await client.query(`
      SELECT 
        trigger_name,
        event_manipulation,
        event_object_table,
        action_statement
      FROM information_schema.triggers
      WHERE trigger_name = 'on_auth_user_created'
      AND event_object_schema = 'auth'
      AND event_object_table = 'users'
    `)

    if (triggerCheck.rows.length > 0) {
      console.log('✅ Trigger "on_auth_user_created" is active')
      console.log('   Event: AFTER INSERT ON auth.users')
      console.log('   Function: public.handle_new_user()\n')
    } else {
      console.warn('⚠️  Warning: Trigger not found (but migration may have succeeded)\n')
    }

    // Check user counts
    const authUsersCount = await client.query('SELECT COUNT(*) FROM auth.users')
    const publicUsersCount = await client.query('SELECT COUNT(*) FROM public.users')
    
    console.log('📊 Current User Counts:')
    console.log(`   auth.users: ${authUsersCount.rows[0].count}`)
    console.log(`   public.users: ${publicUsersCount.rows[0].count}`)
    
    if (parseInt(authUsersCount.rows[0].count) === parseInt(publicUsersCount.rows[0].count)) {
      console.log('✅ All auth.users have corresponding public.users records!\n')
    } else {
      console.warn(`⚠️  Warning: ${parseInt(authUsersCount.rows[0].count) - parseInt(publicUsersCount.rows[0].count)} auth.users missing public.users records\n`)
    }

    console.log('✅ Migration completed successfully!')
    console.log('\n💡 New auth.users will now automatically create public.users records via trigger.')
  } catch (error: any) {
    console.error('\n❌ Migration failed:')
    console.error(error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    process.exit(1)
  } finally {
    await client.end()
  }
}

runMigration()

