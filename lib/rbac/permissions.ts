/**
 * Enterprise RBAC Permission Checking Functions
 * Centralized permission checking for the application
 * 
 * ⚠️ SERVER-SIDE ONLY - Do not import in client components
 * Use lib/rbac/permissions-client.ts for client-side checks
 */

import { createAdminClient } from '@/lib/supabase/admin'
import type { PermissionSlug, RoleSlug, UserPermissions } from '@/types/rbac'

// Re-export constants for convenience (safe to import)
export { PERMISSIONS, ROLES } from '@/types/rbac-constants'

/**
 * Check if a user has a specific permission
 * Uses the database function for efficient checking
 */
export async function hasPermission(
  userId: string,
  permissionSlug: PermissionSlug | string
): Promise<boolean> {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase.rpc('user_has_permission', {
      p_user_id: userId,
      p_permission_slug: permissionSlug,
    })

    if (error) {
      console.error('Error checking permission:', error)
      return false
    }

    return data === true
  } catch (error) {
    console.error('Error in hasPermission:', error)
    return false
  }
}

/**
 * Check if a user has any of the specified permissions
 */
export async function hasAnyPermission(
  userId: string,
  permissionSlugs: (PermissionSlug | string)[]
): Promise<boolean> {
  try {
    const results = await Promise.all(
      permissionSlugs.map(slug => hasPermission(userId, slug))
    )
    return results.some(result => result === true)
  } catch (error) {
    console.error('Error in hasAnyPermission:', error)
    return false
  }
}

/**
 * Check if a user has all of the specified permissions
 */
export async function hasAllPermissions(
  userId: string,
  permissionSlugs: (PermissionSlug | string)[]
): Promise<boolean> {
  try {
    const results = await Promise.all(
      permissionSlugs.map(slug => hasPermission(userId, slug))
    )
    return results.every(result => result === true)
  } catch (error) {
    console.error('Error in hasAllPermissions:', error)
    return false
  }
}

/**
 * Check if a user has a specific role
 */
export async function hasRole(
  userId: string,
  roleSlug: RoleSlug | string
): Promise<boolean> {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase.rpc('user_has_role', {
      p_user_id: userId,
      p_role_slug: roleSlug,
    })

    if (error) {
      console.error('Error checking role:', error)
      return false
    }

    return data === true
  } catch (error) {
    console.error('Error in hasRole:', error)
    return false
  }
}

/**
 * Check if a user has any of the specified roles
 */
export async function hasAnyRole(
  userId: string,
  roleSlugs: (RoleSlug | string)[]
): Promise<boolean> {
  try {
    const results = await Promise.all(
      roleSlugs.map(slug => hasRole(userId, slug))
    )
    return results.some(result => result === true)
  } catch (error) {
    console.error('Error in hasAnyRole:', error)
    return false
  }
}

/**
 * Get all permissions for a user
 * Returns all permissions including those from multiple roles
 */
export async function getUserPermissions(
  userId: string
): Promise<UserPermissions[]> {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase.rpc('get_user_permissions', {
      p_user_id: userId,
    })

    if (error) {
      console.error('Error getting user permissions:', error)
      return []
    }

    return (data || []) as UserPermissions[]
  } catch (error) {
    console.error('Error in getUserPermissions:', error)
    return []
  }
}

/**
 * Get all active roles for a user
 */
export async function getUserRoles(userId: string) {
  try {
    const supabase = createAdminClient()
    
    const { data, error } = await supabase
      .from('user_roles')
      .select(`
        id,
        role_id,
        is_active,
        expires_at,
        assigned_at,
        role:roles (
          id,
          name,
          slug,
          description,
          priority
        )
      `)
      .eq('user_id', userId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      .order('assigned_at', { ascending: false })

    if (error) {
      console.error('Error getting user roles:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Error in getUserRoles:', error)
    return []
  }
}

/**
 * Check if user has admin access (super-admin or admin role)
 */
export async function isAdmin(userId: string): Promise<boolean> {
  return hasAnyRole(userId, ['super-admin', 'admin'])
}

/**
 * Check if user has super admin access
 */
export async function isSuperAdmin(userId: string): Promise<boolean> {
  return hasRole(userId, 'super-admin')
}

/**
 * Server-side permission check for API routes
 * Returns the user if they have the permission, null otherwise
 * @param permissionSlug - The permission to check
 * @param userId - Optional user ID (if not provided, will get from auth)
 */
export async function requirePermission(
  permissionSlug: PermissionSlug | string,
  userId?: string
): Promise<{ userId: string } | null> {
  try {
    let targetUserId = userId
    
    if (!targetUserId) {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return null
      }
      targetUserId = user.id
    }

    const hasPerm = await hasPermission(targetUserId, permissionSlug)
    return hasPerm ? { userId: targetUserId } : null
  } catch (error) {
    console.error('Error in requirePermission:', error)
    return null
  }
}

/**
 * Server-side role check for API routes
 * Returns the user if they have the role, null otherwise
 * @param roleSlug - The role to check
 * @param userId - Optional user ID (if not provided, will get from auth)
 */
export async function requireRole(
  roleSlug: RoleSlug | string,
  userId?: string
): Promise<{ userId: string } | null> {
  try {
    let targetUserId = userId
    
    if (!targetUserId) {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return null
      }
      targetUserId = user.id
    }

    const hasRoleCheck = await hasRole(targetUserId, roleSlug)
    return hasRoleCheck ? { userId: targetUserId } : null
  } catch (error) {
    console.error('Error in requireRole:', error)
    return null
  }
}

/**
 * Server-side admin check for API routes
 * Returns the user if they are admin, null otherwise
 * @param userId - Optional user ID (if not provided, will get from auth)
 */
export async function requireAdmin(userId?: string): Promise<{ userId: string } | null> {
  try {
    let targetUserId = userId
    
    if (!targetUserId) {
      const { createClient } = await import('@/lib/supabase/server')
      const supabase = await createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        return null
      }
      targetUserId = user.id
    }

    const isAdminCheck = await isAdmin(targetUserId)
    return isAdminCheck ? { userId: targetUserId } : null
  } catch (error) {
    console.error('Error in requireAdmin:', error)
    return null
  }
}

