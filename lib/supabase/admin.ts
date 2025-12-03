import { createClient } from '@supabase/supabase-js'

/**
 * Admin Supabase client using SERVICE_ROLE_KEY
 * WARNING: This client bypasses Row Level Security (RLS)
 * Only use this for admin operations (schema queries, migrations, etc.)
 * NEVER expose this to client-side code
 * 
 * SAFE_MODE: When SAFE_MODE=1 is set, this function will throw an error
 * to prevent any scripts from accessing Supabase
 */
export function createAdminClient() {
  // SAFE_MODE check - prevents all database access when enabled
  if (process.env.SAFE_MODE === '1' || process.env.SAFE_MODE === 'true') {
    throw new Error(
      'SAFE_MODE is enabled. Database access is blocked to prevent accidental script execution.\n' +
      'To disable, remove SAFE_MODE from your .env.local file or set it to 0.'
    )
  }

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

