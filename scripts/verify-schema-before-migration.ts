import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

/**
 * Verify database schema before running enterprise migration
 * Uses Supabase client as the source of truth
 */
async function verifySchema() {
  const supabase = createAdminClient()
  
  console.log('🔍 Verifying Database Schema (Using Supabase as Source of Truth)\n')
  console.log('='.repeat(70))
  
  const issues: string[] = []
  const warnings: string[] = []
  
  // 1. Check users table structure
  console.log('\n1. Checking users table...')
  try {
    const { data: usersSample, error } = await supabase
      .from('users')
      .select('*')
      .limit(1)
    
    if (error) {
      issues.push(`❌ Cannot access users table: ${error.message}`)
    } else if (usersSample && usersSample.length > 0) {
      const columns = Object.keys(usersSample[0])
      console.log(`   ✅ Users table accessible`)
      console.log(`   Columns: ${columns.join(', ')}`)
      
      if (!columns.includes('avatar_url')) {
        warnings.push('⚠️  users.avatar_url column missing (will be added by migration)')
      } else {
        console.log(`   ✅ avatar_url column exists`)
      }
    } else {
      console.log(`   ✅ Users table exists (empty)`)
    }
  } catch (error: any) {
    issues.push(`❌ Error checking users table: ${error.message}`)
  }
  
  // 2. Check images table structure
  console.log('\n2. Checking images table...')
  try {
    const { data: imagesSample, error } = await supabase
      .from('images')
      .select('*')
      .limit(1)
    
    if (error) {
      issues.push(`❌ Cannot access images table: ${error.message}`)
    } else if (imagesSample && imagesSample.length > 0) {
      const columns = Object.keys(imagesSample[0])
      console.log(`   ✅ Images table accessible`)
      console.log(`   Columns: ${columns.join(', ')}`)
      
      if (!columns.includes('user_id')) {
        warnings.push('⚠️  images.user_id column missing (will be added by migration)')
      } else {
        console.log(`   ✅ user_id column exists`)
      }
    } else {
      console.log(`   ✅ Images table exists (empty)`)
    }
  } catch (error: any) {
    issues.push(`❌ Error checking images table: ${error.message}`)
  }
  
  // 3. Check services table - verify image_id relationship
  console.log('\n3. Checking services table (image_id relationship)...')
  try {
    const { data: servicesSample, error } = await supabase
      .from('services')
      .select('id, image_id, user_id')
      .limit(1)
    
    if (error) {
      issues.push(`❌ Cannot access services table: ${error.message}`)
    } else if (servicesSample && servicesSample.length > 0) {
      const columns = Object.keys(servicesSample[0])
      console.log(`   ✅ Services table accessible`)
      
      if (!columns.includes('image_id')) {
        issues.push('❌ services.image_id column missing - images table cannot be source of truth!')
      } else {
        console.log(`   ✅ image_id column exists (images table is source of truth)`)
      }
      
      if (!columns.includes('user_id')) {
        warnings.push('⚠️  services.user_id column missing (will be populated by migration)')
      } else {
        console.log(`   ✅ user_id column exists`)
      }
    } else {
      console.log(`   ✅ Services table exists (empty)`)
    }
  } catch (error: any) {
    issues.push(`❌ Error checking services table: ${error.message}`)
  }
  
  // 4. Check profiles table - verify avatar_image_id relationship
  console.log('\n4. Checking profiles table (avatar_image_id relationship)...')
  try {
    const { data: profilesSample, error } = await supabase
      .from('profiles')
      .select('user_id, avatar_image_id')
      .limit(1)
    
    if (error) {
      if (error.message.includes('does not exist')) {
        warnings.push('⚠️  profiles table does not exist (optional)')
      } else {
        issues.push(`❌ Cannot access profiles table: ${error.message}`)
      }
    } else if (profilesSample) {
      console.log(`   ✅ Profiles table accessible`)
      if (profilesSample.length > 0) {
        const columns = Object.keys(profilesSample[0])
        if (columns.includes('avatar_image_id')) {
          console.log(`   ✅ avatar_image_id column exists (images table is source of truth)`)
        }
      }
    }
  } catch (error: any) {
    warnings.push(`⚠️  Error checking profiles table: ${error.message}`)
  }
  
  // 5. Check if hosts and customers tables exist
  console.log('\n5. Checking hosts and customers tables...')
  try {
    const { data: hostsCheck } = await supabase
      .from('hosts')
      .select('id')
      .limit(1)
    
    if (hostsCheck !== null) {
      console.log(`   ✅ Hosts table exists (will be removed by migration)`)
    } else {
      console.log(`   ℹ️  Hosts table does not exist (already migrated?)`)
    }
  } catch (error: any) {
    console.log(`   ℹ️  Hosts table check: ${error.message.includes('does not exist') ? 'Does not exist' : error.message}`)
  }
  
  try {
    const { data: customersCheck } = await supabase
      .from('customers')
      .select('id')
      .limit(1)
    
    if (customersCheck !== null) {
      console.log(`   ✅ Customers table exists (will be removed by migration)`)
    } else {
      console.log(`   ℹ️  Customers table does not exist (already migrated?)`)
    }
  } catch (error: any) {
    console.log(`   ℹ️  Customers table check: ${error.message.includes('does not exist') ? 'Does not exist' : error.message}`)
  }
  
  // Summary
  console.log('\n' + '='.repeat(70))
  console.log('VERIFICATION SUMMARY')
  console.log('='.repeat(70))
  
  if (issues.length === 0 && warnings.length === 0) {
    console.log('\n✅ Schema verification passed! Ready to run migration.\n')
    return true
  }
  
  if (warnings.length > 0) {
    console.log('\n⚠️  Warnings (migration will handle these):')
    warnings.forEach(w => console.log(`   ${w}`))
  }
  
  if (issues.length > 0) {
    console.log('\n❌ Critical Issues (must be fixed before migration):')
    issues.forEach(i => console.log(`   ${i}`))
    console.log('\n❌ Migration cannot proceed until issues are resolved.\n')
    return false
  }
  
  console.log('\n✅ Schema verification passed with warnings. Migration can proceed.\n')
  return true
}

verifySchema()
  .then((canProceed) => {
    if (canProceed) {
      console.log('📋 Next step: Run the migration SQL in Supabase Dashboard > SQL Editor')
      console.log('   File: supabase/migrations/refactor-to-enterprise-db.sql\n')
    }
    process.exit(canProceed ? 0 : 1)
  })
  .catch((error) => {
    console.error('❌ Verification failed:', error.message)
    process.exit(1)
  })

