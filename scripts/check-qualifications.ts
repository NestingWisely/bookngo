import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function checkQualifications() {
  const supabase = createAdminClient()
  
  try {
    // Check the qualifications table structure
    console.log('📊 Checking Qualifications Table...\n')
    
    // Get all qualifications
    const { data: qualifications, error: qualError } = await supabase
      .from('qualifications')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (qualError) {
      console.error('❌ Error fetching qualifications:', qualError)
      return
    }
    
    console.log(`✅ Total Qualifications: ${qualifications?.length || 0}\n`)
    
    if (qualifications && qualifications.length > 0) {
      console.log('📋 Sample Qualifications:')
      qualifications.slice(0, 5).forEach((q, i) => {
        console.log(`\n${i + 1}. ${q.title || 'Untitled'}`)
        console.log(`   ID: ${q.id}`)
        console.log(`   User ID: ${q.user_id || 'NULL'}`)
        console.log(`   Type: ${q.type || 'N/A'}`)
        console.log(`   Description: ${q.description?.substring(0, 50) || 'N/A'}...`)
        console.log(`   Created: ${q.created_at || 'N/A'}`)
      })
      
      // Count by user_id
      const byUser = qualifications.reduce((acc: Record<string, number>, q) => {
        const userId = q.user_id || 'NULL'
        acc[userId] = (acc[userId] || 0) + 1
        return acc
      }, {})
      
      console.log('\n📊 Qualifications by User:')
      Object.entries(byUser).forEach(([userId, count]) => {
        console.log(`   User ${userId}: ${count} qualification(s)`)
      })
      
      // Count by type
      const byType = qualifications.reduce((acc: Record<string, number>, q) => {
        const type = q.type || 'NULL'
        acc[type] = (acc[type] || 0) + 1
        return acc
      }, {})
      
      console.log('\n📊 Qualifications by Type:')
      Object.entries(byType).forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`)
      })
    } else {
      console.log('ℹ️  No qualifications found in the database.')
    }
    
    // Check which services have qualifications
    console.log('\n\n📊 Checking Services with Qualifications...\n')
    
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('id, title, user_id')
      .order('created_at', { ascending: false })
      .limit(100)
    
    if (servicesError) {
      console.error('❌ Error fetching services:', servicesError)
      return
    }
    
    // Get qualifications for each service's user
    const servicesWithQuals: Array<{ service: any; qualCount: number }> = []
    
    for (const service of services || []) {
      if (service.user_id) {
        const { data: userQuals } = await supabase
          .from('qualifications')
          .select('id')
          .eq('user_id', service.user_id)
        
        if (userQuals && userQuals.length > 0) {
          servicesWithQuals.push({
            service,
            qualCount: userQuals.length
          })
        }
      }
    }
    
    console.log(`✅ Services with Qualifications: ${servicesWithQuals.length}`)
    
    if (servicesWithQuals.length > 0) {
      console.log('\n📋 Services with Qualifications:')
      servicesWithQuals.slice(0, 10).forEach(({ service, qualCount }, i) => {
        console.log(`\n${i + 1}. ${service.title || 'Untitled'}`)
        console.log(`   Service ID: ${service.id}`)
        console.log(`   User ID: ${service.user_id}`)
        console.log(`   Qualifications: ${qualCount}`)
      })
    } else {
      console.log('ℹ️  No services have associated qualifications.')
    }
    
    // Check table schema
    console.log('\n\n📊 Qualifications Table Schema:')
    if (qualifications && qualifications.length > 0) {
      const sample = qualifications[0]
      console.log('Columns:')
      Object.keys(sample).forEach(key => {
        const value = sample[key as keyof typeof sample]
        console.log(`   - ${key}: ${typeof value}${value === null ? ' (nullable)' : ''}`)
      })
    } else {
      console.log('ℹ️  Cannot determine schema - no qualifications in table.')
      console.log('   Expected columns based on code: id, user_id, type, title, description, created_at')
    }
    
  } catch (error: any) {
    console.error('❌ Error:', error.message)
  }
}

checkQualifications()

