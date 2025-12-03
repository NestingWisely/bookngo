import dotenv from 'dotenv'
import { join } from 'path'
import { createAdminClient } from '@/lib/supabase/admin'

dotenv.config({ path: join(process.cwd(), '.env.local') })

async function testServicesQuery() {
  const supabase = createAdminClient()
  
  console.log('🔍 Testing Services Query\n')
  console.log('='.repeat(70))
  
  // Test 1: Simple query without joins
  console.log('\n1. Testing simple services query (no joins)...')
  const { data: simpleData, error: simpleError } = await supabase
    .from('services')
    .select('id, title, user_id')
    .limit(5)
  
  if (simpleError) {
    console.error('❌ Simple query failed:', JSON.stringify(simpleError, null, 2))
  } else {
    console.log(`✅ Simple query succeeded: ${simpleData?.length || 0} services`)
  }
  
  // Test 2: Query with user join
  console.log('\n2. Testing services query with user join...')
  const { data: userJoinData, error: userJoinError } = await supabase
    .from('services')
    .select(`
      id,
      title,
      user_id,
      user:users(id, first_name, last_name, email)
    `)
    .limit(5)
  
  if (userJoinError) {
    console.error('❌ User join query failed:', JSON.stringify(userJoinError, null, 2))
    console.error('Error code:', userJoinError.code)
    console.error('Error message:', userJoinError.message)
    console.error('Error details:', userJoinError.details)
    console.error('Error hint:', userJoinError.hint)
  } else {
    console.log(`✅ User join query succeeded: ${userJoinData?.length || 0} services`)
    if (userJoinData && userJoinData.length > 0) {
      console.log('Sample service:', {
        id: userJoinData[0].id,
        title: userJoinData[0].title,
        user_id: userJoinData[0].user_id,
        user: userJoinData[0].user
      })
    }
  }
  
  // Test 3: Query with image join
  console.log('\n3. Testing services query with image join...')
  const { data: imageJoinData, error: imageJoinError } = await supabase
    .from('services')
    .select(`
      id,
      title,
      image_id,
      image:images(id, url)
    `)
    .limit(5)
  
  if (imageJoinError) {
    console.error('❌ Image join query failed:', JSON.stringify(imageJoinError, null, 2))
  } else {
    console.log(`✅ Image join query succeeded: ${imageJoinData?.length || 0} services`)
  }
  
  // Test 4: Full query (like in getServices)
  console.log('\n4. Testing full query (like getServices)...')
  const { data: fullData, error: fullError } = await supabase
    .from('services')
    .select(`
      *,
      image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at),
      category:categories(*, image:images(id, url, alt_text, width, height, size_bytes, mime_type, created_at, updated_at)),
      user:users(id, first_name, last_name, email, phone, location, avatar_url, created_at, updated_at)
    `)
    .limit(5)
  
  if (fullError) {
    console.error('❌ Full query failed:', JSON.stringify(fullError, null, 2))
    console.error('Error code:', fullError.code)
    console.error('Error message:', fullError.message)
    console.error('Error details:', fullError.details)
    console.error('Error hint:', fullError.hint)
  } else {
    console.log(`✅ Full query succeeded: ${fullData?.length || 0} services`)
  }
  
  console.log('\n' + '='.repeat(70))
}

testServicesQuery().catch(console.error)

