import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkUsersSchema() {
  const supabase = createAdminClient()
  
  console.log('🔍 Checking Users Table Schema\n')
  console.log('='.repeat(70))
  
  const { data: usersSample, error } = await supabase
    .from('users')
    .select('*')
    .limit(1)
  
  if (error) {
    console.error('❌ Error:', error.message)
    return
  }
  
  if (usersSample && usersSample.length > 0) {
    const columns = Object.keys(usersSample[0]).sort()
    console.log(`Columns in users table: ${columns.join(', ')}`)
    console.log(`Has role column: ${columns.includes('role') ? '✅ YES' : '❌ NO'}`)
    console.log(`Has avatar_url column: ${columns.includes('avatar_url') ? '✅ YES' : '❌ NO'}`)
  } else {
    console.log('⚠️  No users found (table may be empty)')
  }
}

checkUsersSchema().catch(console.error)

