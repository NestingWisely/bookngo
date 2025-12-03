# Enterprise RBAC Migration Guide

## Overview

This guide explains how to migrate from the simple role-based system to the enterprise-grade RBAC (Role-Based Access Control) system.

## Migration Steps

### 1. Run the Database Migration

```bash
npx tsx scripts/run-rbac-migration.ts
```

This will:
- Create all RBAC tables (roles, permissions, role_permissions, user_roles, role_assignments_audit)
- Seed default roles and permissions
- Migrate existing user roles from `users.role` to `user_roles` table
- Create helper functions and triggers

### 2. Update Your Code

#### Old Way (Simple Role Check)
```typescript
// ❌ Old approach
const { data: profile } = await supabase
  .from('users')
  .select('role')
  .eq('id', user.id)
  .single()

if (profile?.role !== 'admin') {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
```

#### New Way (Permission-Based)
```typescript
// ✅ New approach
import { requirePermission, PERMISSIONS } from '@/lib/rbac/permissions'

const auth = await requirePermission(PERMISSIONS.ADMIN_STATS)
if (!auth) {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
```

### 3. Update API Routes

Replace role checks with permission checks:

```typescript
// Before
if (profile?.role !== 'admin') { ... }

// After
import { requirePermission, PERMISSIONS } from '@/lib/rbac/permissions'
const auth = await requirePermission(PERMISSIONS.USERS_DELETE)
if (!auth) { ... }
```

### 4. Update Client Components

```typescript
// Before
const isAdmin = userProfile?.role === 'admin'

// After
import { isAdmin } from '@/lib/rbac/permissions'
const hasAdminAccess = await isAdmin(userId)
```

### 5. Available Functions

#### Permission Checking
- `hasPermission(userId, permissionSlug)` - Check single permission
- `hasAnyPermission(userId, permissionSlugs[])` - Check any of multiple permissions
- `hasAllPermissions(userId, permissionSlugs[])` - Check all permissions
- `getUserPermissions(userId)` - Get all user permissions

#### Role Checking
- `hasRole(userId, roleSlug)` - Check single role
- `hasAnyRole(userId, roleSlugs[])` - Check any of multiple roles
- `isAdmin(userId)` - Check if user is admin or super-admin
- `isSuperAdmin(userId)` - Check if user is super-admin
- `getUserRoles(userId)` - Get all user roles

#### Server-Side Helpers
- `requirePermission(permissionSlug)` - For API routes
- `requireRole(roleSlug)` - For API routes
- `requireAdmin()` - For API routes

#### Role Management
- `assignRole(userId, roleSlug, options)` - Assign role to user
- `removeRole(userId, roleSlug, removedBy, reason)` - Remove role from user
- `activateRole(userId, roleSlug)` - Activate a deactivated role
- `deactivateRole(userId, roleSlug)` - Deactivate a role

### 6. Permission Constants

Use type-safe permission constants:

```typescript
import { PERMISSIONS } from '@/lib/rbac/permissions'

// Users
PERMISSIONS.USERS_CREATE
PERMISSIONS.USERS_READ
PERMISSIONS.USERS_UPDATE
PERMISSIONS.USERS_DELETE
PERMISSIONS.USERS_MANAGE_ROLES

// Services
PERMISSIONS.SERVICES_CREATE
PERMISSIONS.SERVICES_READ
PERMISSIONS.SERVICES_UPDATE
PERMISSIONS.SERVICES_DELETE
PERMISSIONS.SERVICES_MODERATE

// Categories
PERMISSIONS.CATEGORIES_CREATE
PERMISSIONS.CATEGORIES_READ
PERMISSIONS.CATEGORIES_UPDATE
PERMISSIONS.CATEGORIES_DELETE

// Reviews
PERMISSIONS.REVIEWS_READ
PERMISSIONS.REVIEWS_MODERATE
PERMISSIONS.REVIEWS_DELETE

// Admin
PERMISSIONS.ADMIN_DASHBOARD
PERMISSIONS.ADMIN_STATS
PERMISSIONS.ADMIN_SETTINGS
```

### 7. Migration Complete

The system now exclusively uses the enterprise RBAC system:
- All role checks use the new RBAC functions
- The old `users.role` column is no longer used for access control
- Use `assignRole()` and `removeRole()` to manage user roles

### 8. Testing

After migration, test:
1. ✅ Admin users can access admin routes
2. ✅ Permission checks work correctly
3. ✅ Role assignments are logged in audit table
4. ✅ Multi-role support works
5. ✅ Permission inheritance works

### 9. Monitoring

Monitor the `role_assignments_audit` table to track:
- Who assigned/removed roles
- When role changes occurred
- Reasons for role changes

## Benefits

✅ **Scalability**: Easy to add new roles/permissions
✅ **Flexibility**: Multi-role support, granular permissions
✅ **Security**: Centralized permission checking, audit trail
✅ **Maintainability**: Type-safe, single source of truth
✅ **Enterprise-Ready**: Meets enterprise RBAC standards

## Support

If you encounter issues during migration:
1. Check the migration logs
2. Verify database connection
3. Review the `role_assignments_audit` table
4. Check RLS policies are correctly applied

