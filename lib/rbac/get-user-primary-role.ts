/**
 * Get user's primary role from RBAC system
 * Returns the highest priority active role
 */

import { createAdminClient } from '@/lib/supabase/admin'

export async function getUserPrimaryRole(userId: string): Promise<string | null> {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase
      .from('user_roles')
      .select(`
        role:roles (
          slug,
          name,
          priority
        )
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      .order('priority', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return null
    }

    const role = Array.isArray(data.role) ? data.role[0] : data.role
    return role?.slug || null
  } catch (error) {
    console.error('Error getting user primary role:', error)
    return null
  }
}

/**
 * Get user's role display name
 */
export async function getUserRoleDisplayName(userId: string): Promise<string | null> {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase
      .from('user_roles')
      .select(`
        role:roles (
          slug,
          name,
          priority
        )
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      .order('priority', { ascending: false })
      .limit(1)
      .single()

    if (error || !data) {
      return null
    }

    const role = Array.isArray(data.role) ? data.role[0] : data.role
    if (!role) return null

    // Map role slugs to display names
    const displayNames: Record<string, string> = {
      'super-admin': 'Super Admin',
      'admin': 'Admin',
      'moderator': 'Moderator',
      'service-provider': 'Service Provider',
      'user': 'User',
    }

    return displayNames[role.slug] || role.name || role.slug
  } catch (error) {
    console.error('Error getting user role display name:', error)
    return null
  }
}

