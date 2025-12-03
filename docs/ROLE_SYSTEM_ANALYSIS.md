# Role System Analysis & Enterprise-Grade RBAC Proposal

## Current System Analysis

### ❌ Current Implementation Issues

1. **Simple Enum-Based Approach**
   - Single `role` TEXT column in `users` table
   - CHECK constraint: `role IN ('admin', 'user', 'host', 'super-admin')`
   - No separate roles table
   - No permissions system
   - Hard-coded role values throughout codebase

2. **Role Storage Inconsistency**
   - `auth.users.is_super_admin` (boolean)
   - `auth.users.app_metadata.role` (string)
   - `public.users.role` (string)
   - Three different places storing role information = potential for inconsistency

3. **No Granular Permissions**
   - Can't assign specific permissions (e.g., "can_delete_users" but not "can_create_users")
   - All-or-nothing approach per role
   - Hard to extend without database migrations

4. **No Multi-Role Support**
   - User can only have ONE role
   - Can't be both "admin" AND "moderator" simultaneously
   - No role hierarchy

5. **Scattered Role Checks**
   - Hard-coded checks: `profile?.role !== 'admin'`
   - No centralized permission checking
   - Inconsistent validation across codebase
   - `useRequireAdmin` hook is commented out (not enforcing!)

6. **No Audit Trail**
   - No logging of role changes
   - No history of who assigned what role when
   - No tracking of permission changes

7. **No Role Templates**
   - Can't create custom roles
   - Can't duplicate role configurations
   - Must modify database schema to add new roles

## ✅ Enterprise-Grade RBAC System

### Architecture Overview

```
┌─────────────┐
│   users     │
└──────┬──────┘
       │
       │ (many-to-many)
       │
┌──────▼──────────┐      ┌──────────────┐
│  user_roles     │─────▶│    roles     │
└─────────────────┘      └──────┬───────┘
                                 │
                                 │ (many-to-many)
                                 │
                        ┌────────▼──────────┐
                        │ role_permissions   │
                        └────────┬───────────┘
                                  │
                                  │ (many-to-many)
                                  │
                         ┌────────▼──────────┐
                         │   permissions     │
                         └───────────────────┘
```

### Database Schema

#### 1. `roles` Table
```sql
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,                    -- 'admin', 'moderator', 'service-provider'
  slug TEXT UNIQUE NOT NULL,                    -- 'admin', 'moderator', 'service-provider'
  description TEXT,
  is_system_role BOOLEAN DEFAULT false,        -- Can't be deleted if true
  parent_role_id UUID REFERENCES roles(id),   -- Role hierarchy support
  priority INTEGER DEFAULT 0,                   -- For sorting/display
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 2. `permissions` Table
```sql
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,                    -- 'users.create', 'users.delete'
  slug TEXT UNIQUE NOT NULL,                    -- 'users.create', 'users.delete'
  description TEXT,
  resource TEXT NOT NULL,                       -- 'users', 'services', 'categories'
  action TEXT NOT NULL,                         -- 'create', 'read', 'update', 'delete'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 3. `role_permissions` Junction Table
```sql
CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted BOOLEAN DEFAULT true,                 -- Can revoke specific permissions
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(role_id, permission_id)
);
```

#### 4. `user_roles` Junction Table
```sql
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES users(id),       -- Who assigned this role
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,         -- Optional: temporary roles
  is_active BOOLEAN DEFAULT true,              -- Can deactivate without deleting
  notes TEXT,                                   -- Why was this role assigned?
  UNIQUE(user_id, role_id)
);
```

#### 5. `role_assignments_audit` Table
```sql
CREATE TABLE role_assignments_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  role_id UUID REFERENCES roles(id),
  action TEXT NOT NULL,                         -- 'assigned', 'removed', 'activated', 'deactivated'
  performed_by UUID REFERENCES users(id),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reason TEXT,
  metadata JSONB                               -- Additional context
);
```

### Key Features

1. **Multi-Role Support**
   - Users can have multiple roles simultaneously
   - Roles can be activated/deactivated without deletion
   - Temporary roles with expiration dates

2. **Granular Permissions**
   - Fine-grained control: `users.create`, `users.delete`, `services.moderate`
   - Resource-based: `users`, `services`, `categories`, `reviews`
   - Action-based: `create`, `read`, `update`, `delete`, `moderate`

3. **Role Hierarchy**
   - Parent-child relationships between roles
   - Inherit permissions from parent roles
   - Example: "Senior Admin" inherits from "Admin"

4. **Centralized Permission Checking**
   - Single source of truth for permissions
   - Reusable permission checking functions
   - Type-safe permission constants

5. **Audit Trail**
   - Complete history of role assignments
   - Track who assigned what role when
   - Reason/notes for role changes

6. **System Roles Protection**
   - System roles can't be deleted
   - Prevents accidental removal of critical roles

### Migration Strategy

1. **Phase 1: Create New Tables**
   - Create `roles`, `permissions`, `role_permissions`, `user_roles`, `role_assignments_audit`
   - Seed with default roles and permissions

2. **Phase 2: Migrate Existing Data**
   - Map existing `users.role` values to new `roles` table
   - Create `user_roles` records for all existing users
   - Preserve existing role assignments

3. **Phase 3: Update Application Code**
   - Replace hard-coded role checks with permission checks
   - Implement centralized permission checking functions
   - Update all API routes and components

4. **Phase 4: Deprecate Old System**
   - Keep `users.role` column for backward compatibility
   - Gradually migrate to new system
   - Remove old column after full migration

### Benefits

✅ **Scalability**: Easy to add new roles/permissions without migrations
✅ **Flexibility**: Multi-role support, temporary roles, granular permissions
✅ **Security**: Centralized permission checking, audit trail
✅ **Maintainability**: Single source of truth, type-safe
✅ **Enterprise-Ready**: Meets enterprise RBAC standards

### Example Usage

```typescript
// Check if user has specific permission
const canDeleteUsers = await hasPermission(userId, 'users.delete')

// Check if user has any of multiple permissions
const canManageUsers = await hasAnyPermission(userId, ['users.create', 'users.update', 'users.delete'])

// Check if user has role
const isAdmin = await hasRole(userId, 'admin')

// Get all user permissions (including inherited)
const permissions = await getUserPermissions(userId)

// Assign role to user
await assignRole(userId, 'moderator', assignedBy, { notes: 'Promoted for excellent service' })
```

## Recommendation

**The current system is NOT enterprise-grade.** It's a basic enum-based approach suitable for small applications but will become a bottleneck as the application grows.

**Recommendation**: Implement the enterprise-grade RBAC system outlined above to ensure:
- Scalability for future growth
- Security and audit compliance
- Flexibility for complex permission requirements
- Maintainability and developer experience

