/**
 * Supabase exports
 * Central export point for all Supabase-related functions
 */

// Queries
export * from './queries'

// CRUD operations
export * from './crud'

// User helpers (distinguishes hosts from customers)
export * from './user-helpers'

// Server client
export { createClient } from './server'

// Admin client
export { createAdminClient } from './admin'

