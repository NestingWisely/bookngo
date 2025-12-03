/**
 * Fix the relationship between services, hosts, and users
 * This script will:
 * 1. Add a user_id column to services table if it doesn't exist
 * 2. Match hosts to users by name and update services.user_id
 * 3. Report on the results
 */

import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })

async function fixHostUserRelationship() {
  try {
    const supabase = createAdminClient()
    
    console.log('🔧 Fixing host-user relationship for services...\n')
    
    // Step 1: Check if user_id column exists in services table
    console.log('Step 1: Checking services table schema...')
    const { data: columns, error: columnsError } = await supabase
      .rpc('exec_sql', {
        sql: `
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = 'services' 
          AND column_name = 'user_id'
        `
      })
    
    // Alternative: Try to select user_id to see if it exists
    const { error: testError } = await supabase
      .from('services')
      .select('user_id')
      .limit(1)
    
    const hasUserIdColumn = !testError || testError.code !== 'PGRST116'
    
    if (!hasUserIdColumn) {
      console.log('⚠️  user_id column does not exist. Creating it...')
      
      // Add user_id column
      const { error: alterError } = await supabase.rpc('exec_sql', {
        sql: `
          ALTER TABLE services 
          ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
          CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
        `
      })
      
      if (alterError) {
        console.error('❌ Error adding user_id column:', alterError.message)
        console.log('⚠️  You may need to run this migration manually in Supabase SQL editor')
        console.log('\nSQL to run:')
        console.log(`
          ALTER TABLE services 
          ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;
          CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
        `)
        process.exit(1)
      }
      
      console.log('✅ user_id column created\n')
    } else {
      console.log('✅ user_id column already exists\n')
    }
    
    // Step 2: Get all services with their hosts
    console.log('Step 2: Fetching services and hosts...')
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('id, title, host_id')
      .not('host_id', 'is', null)
    
    if (servicesError) {
      console.error('❌ Error fetching services:', servicesError.message)
      process.exit(1)
    }
    
    console.log(`📊 Found ${services?.length || 0} services with host_id\n`)
    
    // Step 3: Get all hosts
    const { data: hosts, error: hostsError } = await supabase
      .from('hosts')
      .select('id, name')
    
    if (hostsError) {
      console.error('❌ Error fetching hosts:', hostsError.message)
      process.exit(1)
    }
    
    console.log(`📋 Found ${hosts?.length || 0} hosts\n`)
    
    // Step 4: Get all users
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, email, first_name, last_name')
      .limit(20000)
    
    if (usersError) {
      console.error('❌ Error fetching users:', usersError.message)
      process.exit(1)
    }
    
    console.log(`👥 Found ${users?.length || 0} users\n`)
    
    // Step 5: Create mapping from host to user
    console.log('Step 3: Creating host-to-user mapping...')
    const hostToUserMap = new Map<string, string>()
    
    if (hosts && users) {
      for (const host of hosts) {
        // Try to find a user with matching name
        const matchedUser = users.find(u => {
          const fullName = `${u.first_name} ${u.last_name}`.trim()
          return fullName === host.name
        })
        
        if (matchedUser) {
          hostToUserMap.set(host.id, matchedUser.id)
        }
      }
    }
    
    console.log(`✅ Mapped ${hostToUserMap.size} hosts to users\n`)
    
    // Step 6: Update services with user_id
    console.log('Step 4: Updating services with user_id...')
    let updatedCount = 0
    let skippedCount = 0
    
    if (services) {
      for (const service of services) {
        if (service.host_id) {
          const userId = hostToUserMap.get(service.host_id)
          
          if (userId) {
            const { error: updateError } = await supabase
              .from('services')
              .update({ user_id: userId })
              .eq('id', service.id)
            
            if (updateError) {
              console.error(`❌ Error updating service ${service.id}:`, updateError.message)
            } else {
              updatedCount++
            }
          } else {
            skippedCount++
          }
        }
      }
    }
    
    console.log(`✅ Updated ${updatedCount} services with user_id`)
    console.log(`⚠️  Skipped ${skippedCount} services (no matching user found)\n`)
    
    // Step 7: Verify results
    console.log('Step 5: Verifying results...')
    const { data: updatedServices, error: verifyError } = await supabase
      .from('services')
      .select('id, user_id, host_id')
      .not('user_id', 'is', null)
      .limit(100)
    
    if (verifyError) {
      console.error('❌ Error verifying:', verifyError.message)
    } else {
      console.log(`✅ ${updatedServices?.length || 0} services now have user_id set\n`)
    }
    
    // Summary
    console.log('='.repeat(60))
    console.log('SUMMARY')
    console.log('='.repeat(60))
    console.log(`Total services: ${services?.length || 0}`)
    console.log(`Hosts mapped to users: ${hostToUserMap.size}`)
    console.log(`Services updated: ${updatedCount}`)
    console.log(`Services without matching user: ${skippedCount}`)
    console.log('\n✅ Migration complete!')
    console.log('\n⚠️  Note: You may need to update your code to use user_id instead of host_id for ownership checks')
    
    process.exit(0)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    console.error(error.stack)
    process.exit(1)
  }
}

fixHostUserRelationship()

