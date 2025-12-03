/**
 * RBAC Constants - Safe to import in client components
 * These are just constants, no server-side code
 */

// Permission constants for type safety
export const PERMISSIONS = {
  // Users
  USERS_CREATE: 'users.create',
  USERS_READ: 'users.read',
  USERS_UPDATE: 'users.update',
  USERS_DELETE: 'users.delete',
  USERS_MANAGE_ROLES: 'users.manage_roles',
  
  // Services
  SERVICES_CREATE: 'services.create',
  SERVICES_READ: 'services.read',
  SERVICES_UPDATE: 'services.update',
  SERVICES_DELETE: 'services.delete',
  SERVICES_MODERATE: 'services.moderate',
  
  // Categories
  CATEGORIES_CREATE: 'categories.create',
  CATEGORIES_READ: 'categories.read',
  CATEGORIES_UPDATE: 'categories.update',
  CATEGORIES_DELETE: 'categories.delete',
  
  // Reviews
  REVIEWS_READ: 'reviews.read',
  REVIEWS_MODERATE: 'reviews.moderate',
  REVIEWS_DELETE: 'reviews.delete',
  
  // Admin
  ADMIN_DASHBOARD: 'admin.dashboard',
  ADMIN_STATS: 'admin.stats',
  ADMIN_SETTINGS: 'admin.settings',
} as const

export type PermissionSlug = typeof PERMISSIONS[keyof typeof PERMISSIONS]

// Role constants
export const ROLES = {
  SUPER_ADMIN: 'super-admin',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
  SERVICE_PROVIDER: 'service-provider',
  USER: 'user',
} as const

export type RoleSlug = typeof ROLES[keyof typeof ROLES]

