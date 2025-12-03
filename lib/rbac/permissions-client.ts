/**
 * Client-Side RBAC Permission Checking Functions
 * These functions use API routes instead of direct database access
 * Safe to use in client components
 */

import type { PermissionSlug, RoleSlug } from '@/types/rbac'

/**
 * Check if current user has a specific permission (client-side)
 * Uses API route for permission checking
 */
export async function hasPermissionClient(
  permissionSlug: PermissionSlug | string
): Promise<boolean> {
  try {
    const response = await fetch(`/api/rbac/check-permission?permission=${encodeURIComponent(permissionSlug)}`)
    if (!response.ok) {
      return false
    }
    const data = await response.json()
    return data.hasPermission === true
  } catch (error) {
    console.error('Error checking permission:', error)
    return false
  }
}

/**
 * Check if current user has any of the specified permissions (client-side)
 */
export async function hasAnyPermissionClient(
  permissionSlugs: (PermissionSlug | string)[]
): Promise<boolean> {
  try {
    const response = await fetch('/api/rbac/check-permissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissionSlugs }),
    })
    if (!response.ok) {
      return false
    }
    const data = await response.json()
    return data.hasAnyPermission === true
  } catch (error) {
    console.error('Error checking permissions:', error)
    return false
  }
}

/**
 * Check if current user has a specific role (client-side)
 */
export async function hasRoleClient(
  roleSlug: RoleSlug | string
): Promise<boolean> {
  try {
    const response = await fetch(`/api/rbac/check-role?role=${encodeURIComponent(roleSlug)}`)
    if (!response.ok) {
      return false
    }
    const data = await response.json()
    return data.hasRole === true
  } catch (error) {
    console.error('Error checking role:', error)
    return false
  }
}

/**
 * Check if current user has any of the specified roles (client-side)
 */
export async function hasAnyRoleClient(
  roleSlugs: (RoleSlug | string)[]
): Promise<boolean> {
  try {
    const response = await fetch('/api/rbac/check-roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roleSlugs }),
    })
    if (!response.ok) {
      return false
    }
    const data = await response.json()
    return data.hasAnyRole === true
  } catch (error) {
    console.error('Error checking roles:', error)
    return false
  }
}

/**
 * Check if current user has admin access (client-side)
 */
export async function isAdminClient(): Promise<boolean> {
  return hasAnyRoleClient(['super-admin', 'admin'])
}

/**
 * Check if current user has super admin access (client-side)
 */
export async function isSuperAdminClient(): Promise<boolean> {
  return hasRoleClient('super-admin')
}

