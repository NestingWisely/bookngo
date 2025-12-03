/**
 * Check actual services table schema by connecting to Supabase
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkServicesSchema() {
  try {
    const supabase = createAdminClient()
    
    console.log('Checking services table schema...\n')
    console.log('='.repeat(60))
    
    // Get a sample row to see what columns exist
    console.log('\n1. Fetching sample row to see available columns...')
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .limit(1)
    
    if (error) {
      console.error('❌ Error fetching data:', error.message)
      console.error('Error code:', error.code)
      return
    }
    
    if (data && data.length > 0) {
      const columns = Object.keys(data[0]).sort()
      console.log(`✅ Found ${columns.length} columns in services table:`)
      console.log(columns.join(', '))
      console.log(`\nHas user_id column: ${'user_id' in data[0] ? '✅ YES' : '❌ NO'}`)
      
      if ('user_id' in data[0]) {
        console.log(`user_id value in sample: ${data[0].user_id || 'NULL'}`)
      }
    } else {
      console.log('⚠️  No data returned (table might be empty)')
    }
    
    // Try to query information_schema using RPC (if available)
    console.log('\n2. Attempting to query information_schema...')
    try {
      const { data: schemaData, error: schemaError } = await supabase.rpc('exec_sql', {
        query: `
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = 'services'
          ORDER BY column_name;
        `
      })
      
      if (!schemaError && schemaData) {
        console.log('✅ Schema from information_schema:')
        console.table(schemaData)
      } else {
        console.log('⚠️  RPC exec_sql not available or failed')
      }
    } catch (rpcError: any) {
      console.log('⚠️  RPC not available:', rpcError.message)
    }
    
    // Try direct SELECT of user_id to see what error we get
    console.log('\n3. Testing SELECT user_id directly...')
    const { data: userIdData, error: userIdError } = await supabase
      .from('services')
      .select('id, user_id')
      .limit(1)
    
    if (userIdError) {
      console.log(`❌ Error: ${userIdError.message}`)
      console.log(`Error code: ${userIdError.code}`)
      if (userIdError.code === 'PGRST116') {
        console.log('⚠️  This means the column does NOT exist in PostgREST schema')
      }
    } else {
      console.log('✅ SELECT user_id succeeded')
      if (userIdData && userIdData.length > 0) {
        console.log(`Sample user_id value: ${userIdData[0].user_id || 'NULL'}`)
      }
    }
    
    // Try UPDATE to see what error we get
    console.log('\n4. Testing UPDATE user_id...')
    if (data && data.length > 0 && data[0].id) {
      const { error: updateError } = await supabase
        .from('services')
        .update({ user_id: null })
        .eq('id', data[0].id)
      
      if (updateError) {
        console.log(`❌ UPDATE Error: ${updateError.message}`)
        console.log(`Error code: ${updateError.code}`)
        if (updateError.message.includes('schema cache')) {
          console.log('⚠️  This is a PostgREST schema cache issue')
        }
      } else {
        console.log('✅ UPDATE succeeded (column exists and is writable)')
      }
    }
    
    console.log('\n' + '='.repeat(60))
    console.log('Summary:')
    console.log('='.repeat(60))
    
  } catch (error: any) {
    console.error('❌ Fatal error:', error.message)
    console.error(error.stack)
  }
}

checkServicesSchema()

