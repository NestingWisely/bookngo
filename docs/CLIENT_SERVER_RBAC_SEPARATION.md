# Client/Server RBAC Separation

## Problem

The original `lib/rbac/permissions.ts` file used server-only code (`createClient` from `lib/supabase/server`), which cannot be imported in client components. This caused build errors when client components tried to use RBAC functions.

## Solution

Created separate modules for client-side and server-side RBAC operations:

### Client-Side (`lib/rbac/permissions-client.ts`)
- ✅ Safe to import in client components
- ✅ Uses API routes instead of direct database access
- ✅ Functions: `hasPermissionClient()`, `hasRoleClient()`, `isAdminClient()`, etc.

### Server-Side (`lib/rbac/permissions.ts`)
- ⚠️ **SERVER-ONLY** - Do not import in client components
- ✅ Uses direct database access via admin client
- ✅ Functions: `hasPermission()`, `hasRole()`, `isAdmin()`, `requirePermission()`, etc.

### Constants (`types/rbac-constants.ts`)
- ✅ Safe to import anywhere (just constants)
- ✅ Contains `PERMISSIONS` and `ROLES` constants

## Usage

### In Client Components
```typescript
import { isAdminClient, hasPermissionClient } from '@/lib/rbac/permissions-client'
import { PERMISSIONS } from '@/types/rbac-constants'

// Check admin access
const isAdmin = await isAdminClient()

// Check permission
const canDelete = await hasPermissionClient(PERMISSIONS.USERS_DELETE)
```

### In Server Components / API Routes
```typescript
import { requirePermission, isAdmin } from '@/lib/rbac/permissions'
import { PERMISSIONS } from '@/types/rbac-constants'

// In API route
const auth = await requirePermission(PERMISSIONS.USERS_DELETE)
if (!auth) {
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
}
```

## API Routes Created

- `GET /api/rbac/check-permission?permission=users.delete` - Check single permission
- `POST /api/rbac/check-permissions` - Check multiple permissions
- `GET /api/rbac/check-role?role=admin` - Check single role
- `POST /api/rbac/check-roles` - Check multiple roles
- `GET /api/rbac/user-role-display` - Get user's role display name

## Files Updated

- ✅ `lib/auth/useRequireAdmin.tsx` - Now uses `isAdminClient()`
- ✅ `app/dashboard/profile/page.tsx` - Uses API route for role display
- ✅ `app/api/stats/admin/route.ts` - Uses `requirePermission()` (server-side)
- ✅ `app/api/users/bulk/route.ts` - Uses `requireAdmin()` (server-side)
- ✅ `proxy.ts` - Uses dynamic import of `isAdmin()` (server-side middleware)

## Important Notes

⚠️ **Never import `lib/rbac/permissions.ts` in client components**
- Use `lib/rbac/permissions-client.ts` instead
- Or use the API routes directly

✅ **Constants are safe to import anywhere**
- `PERMISSIONS` and `ROLES` from `types/rbac-constants.ts`
- No server-only dependencies

✅ **Server-side functions use dynamic imports**
- `requirePermission()`, `requireRole()`, `requireAdmin()` use dynamic imports
- Safe for server-side use only

