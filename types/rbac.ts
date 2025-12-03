/**
 * Enterprise RBAC (Role-Based Access Control) Type Definitions
 */

export interface Role {
  id: string
  name: string
  slug: string
  description?: string
  is_system_role: boolean
  parent_role_id?: string
  priority: number
  created_at: string
  updated_at: string
}

export interface Permission {
  id: string
  name: string
  slug: string
  description?: string
  resource: string
  action: string
  created_at: string
}

export interface RolePermission {
  id: string
  role_id: string
  permission_id: string
  granted: boolean
  created_at: string
  role?: Role
  permission?: Permission
}

export interface UserRole {
  id: string
  user_id: string
  role_id: string
  assigned_by?: string
  assigned_at: string
  expires_at?: string
  is_active: boolean
  notes?: string
  role?: Role
  assigned_by_user?: {
    id: string
    first_name: string
    last_name: string
    email: string
  }
}

export interface RoleAssignmentAudit {
  id: string
  user_id: string
  role_id?: string
  action: 'assigned' | 'removed' | 'activated' | 'deactivated'
  performed_by?: string
  performed_at: string
  reason?: string
  metadata?: Record<string, any>
}

export interface UserPermissions {
  permission_slug: string
  permission_name: string
  resource: string
  action: string
}

// Permission and Role constants are now in types/rbac-constants.ts
// Import them from there for client-side use
export type { PermissionSlug, RoleSlug } from '@/types/rbac-constants'

// Resource constants
export const RESOURCES = {
  USERS: 'users',
  SERVICES: 'services',
  CATEGORIES: 'categories',
  REVIEWS: 'reviews',
  ADMIN: 'admin',
} as const

export type Resource = typeof RESOURCES[keyof typeof RESOURCES]

// Action constants
export const ACTIONS = {
  CREATE: 'create',
  READ: 'read',
  UPDATE: 'update',
  DELETE: 'delete',
  MODERATE: 'moderate',
  MANAGE_ROLES: 'manage_roles',
  DASHBOARD: 'dashboard',
  STATS: 'stats',
  SETTINGS: 'settings',
} as const

export type Action = typeof ACTIONS[keyof typeof ACTIONS]

