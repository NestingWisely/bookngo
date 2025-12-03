# RBAC System - No Backward Compatibility

## Overview

The enterprise RBAC system is now the **exclusive** method for role and permission management. All backward compatibility with the old `users.role` column has been removed.

## What Changed

### ✅ Removed Backward Compatibility

1. **proxy.ts** - Removed fallback to `users.role` column
2. **CRUD Functions** - Removed `role` field updates from `updateUser()` and `updateProfile()`
3. **Profile Page** - Now fetches roles from RBAC system using `getUserRoleDisplayName()`
4. **RLS Policies** - Updated to use RBAC instead of `users.role` checks
5. **API Routes** - All use `requirePermission()` or `requireAdmin()` from RBAC

### ✅ Updated Components

- `app/dashboard/profile/page.tsx` - Uses `getUserRoleDisplayName()` from RBAC
- `app/api/stats/admin/route.ts` - Uses `requirePermission(PERMISSIONS.ADMIN_STATS)`
- `app/api/users/bulk/route.ts` - Uses `requireAdmin()`
- `proxy.ts` - Uses `isAdmin()` from RBAC (no fallback)
- `lib/supabase/crud.ts` - Removed role field updates

### ✅ Updated RLS Policies

- `messages` table - Now checks RBAC roles
- `user_verifications` table - Now checks RBAC roles

## How to Manage Roles

### Assign Role to User

```typescript
import { assignRole } from '@/lib/rbac/assign-role'

await assignRole(userId, 'admin', {
  assignedBy: currentUserId,
  notes: 'Promoted to admin'
})
```

### Remove Role from User

```typescript
import { removeRole } from '@/lib/rbac/assign-role'

await removeRole(userId, 'admin', currentUserId, 'Demoted from admin')
```

### Check Permissions

```typescript
import { hasPermission, PERMISSIONS } from '@/lib/rbac/permissions'

const canDelete = await hasPermission(userId, PERMISSIONS.USERS_DELETE)
```

### Check Roles

```typescript
import { hasRole, isAdmin } from '@/lib/rbac/permissions'

const isAdminUser = await isAdmin(userId)
const isModerator = await hasRole(userId, 'moderator')
```

## Important Notes

⚠️ **The `users.role` column is no longer used for access control**

- Role information is stored in the `user_roles` table
- All permission checks use the RBAC system
- The `users.role` column may still exist in the database but is not used

⚠️ **Always use RBAC functions for role management**

- Never update `users.role` directly
- Use `assignRole()` and `removeRole()` functions
- All role changes are automatically audited

## Migration Status

✅ **Complete** - All code has been updated to use RBAC exclusively
✅ **No Fallbacks** - No backward compatibility code remains
✅ **RLS Updated** - All policies use RBAC
✅ **Documentation Updated** - All references to backward compatibility removed

