import { createClient } from '@supabase/supabase-js'

/**
 * Admin Supabase client using SERVICE_ROLE_KEY
 * WARNING: This client bypasses Row Level Security (RLS)
 * Only use this for admin operations (schema queries, migrations, etc.)
 * NEVER expose this to client-side code
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      'Missing Supabase environment variables. Please check your .env.local file.'
    )
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

