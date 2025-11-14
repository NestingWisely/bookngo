import { createAdminClient } from '../lib/supabase/admin'
import * as dotenv from 'dotenv'
import { join } from 'path'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function getServiceId() {
  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('services')
    .select('id, title')
    .limit(1)
    .single()
  
  if (error) {
    console.error('Error:', error.message)
    process.exit(1)
  } else {
    console.log('Service ID:', data.id)
    console.log('Service Title:', data.title)
  }
}

getServiceId()

