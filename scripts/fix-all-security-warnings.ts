import dotenv from 'dotenv'
import { join } from 'path'
import { Client } from 'pg'
import { readFileSync } from 'fs'
import { createAdminClient } from '../lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_PASSWORD = process.env.SUPABASE_PASSWORD

async function verifyFunctionsFixed() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    throw new Error('Missing required environment variables')
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })

  await client.connect()

  try {
    console.log('🔍 Verifying function search_path fixes...\n')

    const functions = [
      'update_updated_at_column',
      'update_conversation_last_message',
      'calculate_user_response_time',
      'calculate_user_response_rate',
    ]

    let allFixed = true

    for (const funcName of functions) {
      const query = `
        SELECT 
          p.proname as function_name,
          pg_get_functiondef(p.oid) as function_def
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
        AND p.proname = $1
      `

      const result = await client.query(query, [funcName])

      if (result.rows.length === 0) {
        console.log(`⚠️  Function ${funcName} not found`)
        allFixed = false
        continue
      }

      const functionDef = result.rows[0].function_def
      const hasSearchPath = functionDef.includes('SET search_path') || functionDef.includes('set search_path')

      if (hasSearchPath) {
        console.log(`✅ ${funcName} - search_path is set`)
      } else {
        console.log(`❌ ${funcName} - search_path is NOT set`)
        allFixed = false
      }
    }

    return allFixed
  } finally {
    await client.end()
  }
}

async function applyFunctionFixes() {
  if (!SUPABASE_URL || !SUPABASE_PASSWORD) {
    throw new Error('Missing required environment variables')
  }

  const projectRef = SUPABASE_URL.replace('https://', '').replace('.supabase.co', '')
  const connectionString = `postgresql://postgres.${projectRef}:${encodeURIComponent(SUPABASE_PASSWORD)}@aws-0-us-west-2.pooler.supabase.com:6543/postgres?sslmode=require`

  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'

  const client = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    statement_timeout: 1800000,
    query_timeout: 1800000,
  })

  await client.connect()

  try {
    console.log('🔧 Applying function search_path fixes...\n')

    const sqlPath = join(process.cwd(), 'supabase/migrations/fix-function-search-path-security.sql')
    const fullSQL = readFileSync(sqlPath, 'utf-8')

    client.on('notice', (msg) => {
      console.log(`   ${msg.message}`)
    })

    await client.query(fullSQL)
    console.log('\n✅ Function fixes applied successfully!\n')

    // Wait for cache refresh
    console.log('⏳ Waiting 10 seconds for cache refresh...\n')
    await new Promise(resolve => setTimeout(resolve, 10000))

    // Verify fixes
    const allFixed = await verifyFunctionsFixed()
    return allFixed
  } finally {
    await client.end()
  }
}

async function tryEnableLeakedPasswordProtection() {
  console.log('\n🔒 Attempting to enable leaked password protection...\n')

  try {
    const supabase = createAdminClient()

    // Try to access auth settings via Management API
    // Note: This may not be available in all Supabase versions
    // If it fails, we'll provide manual instructions

    const { data, error } = await supabase.auth.admin.listUsers()

    if (error) {
      console.log('⚠️  Cannot access auth settings via API')
      console.log('   Leaked password protection must be enabled manually in the dashboard\n')
      return false
    }

    // Unfortunately, Supabase doesn't expose an API endpoint to enable leaked password protection
    // This must be done manually in the dashboard
    console.log('⚠️  Leaked password protection cannot be enabled via API')
    console.log('   This feature must be enabled manually in the Supabase Dashboard\n')
    return false
  } catch (error: any) {
    console.log('⚠️  Cannot enable leaked password protection via API')
    console.log('   Manual configuration required in Supabase Dashboard\n')
    return false
  }
}

async function main() {
  console.log('🔒 FIXING ALL SUPABASE SECURITY WARNINGS\n')
  console.log('='.repeat(70))
  console.log('')

  try {
    // Step 1: Check if functions are already fixed
    console.log('Step 1: Checking current function status...\n')
    let functionsFixed = await verifyFunctionsFixed()

    // Step 2: Apply fixes if needed
    if (!functionsFixed) {
      console.log('\n' + '='.repeat(70))
      console.log('Step 2: Applying function fixes...\n')
      functionsFixed = await applyFunctionFixes()
    } else {
      console.log('\n✅ All functions already have secure search_path settings!\n')
    }

    // Step 3: Try to enable leaked password protection
    console.log('='.repeat(70))
    const leakedPasswordFixed = await tryEnableLeakedPasswordProtection()

    // Final summary
    console.log('='.repeat(70))
    console.log('📊 SECURITY FIXES SUMMARY')
    console.log('='.repeat(70))
    console.log(`Function Search Path Issues (4 functions): ${functionsFixed ? '✅ FIXED' : '❌ FAILED'}`)
    console.log(`Leaked Password Protection: ${leakedPasswordFixed ? '✅ ENABLED' : '⚠️  REQUIRES MANUAL CONFIGURATION'}`)
    console.log('')

    if (!leakedPasswordFixed) {
      console.log('📋 MANUAL STEPS REQUIRED FOR LEAKED PASSWORD PROTECTION:')
      console.log('')
      console.log('1. Go to: https://supabase.com/dashboard')
      console.log('2. Select your project')
      console.log('3. Navigate to: Authentication → Settings (or Policies)')
      console.log('4. Find "Password Security" or "Leaked Password Protection" section')
      console.log('5. Enable "Check passwords against HaveIBeenPwned"')
      console.log('6. Save the changes')
      console.log('')
      console.log('Documentation: https://supabase.com/docs/guides/auth/password-security')
      console.log('')
    }

    if (functionsFixed && leakedPasswordFixed) {
      console.log('✅ ALL SECURITY WARNINGS HAVE BEEN FIXED!')
      console.log('   Refresh the Supabase Advisor to verify.')
    } else if (functionsFixed) {
      console.log('✅ Function security issues fixed!')
      console.log('⚠️  Please enable leaked password protection manually in the dashboard.')
    } else {
      console.log('❌ Some fixes failed. Please check the errors above.')
      process.exit(1)
    }
  } catch (error: any) {
    console.error('\n❌ Error:', error.message)
    console.error('\nPlease check your environment variables and try again.')
    process.exit(1)
  }
}

main().catch(console.error)

