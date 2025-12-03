-- ============================================================================
-- ENTERPRISE-GRADE RBAC (Role-Based Access Control) SYSTEM
-- ============================================================================
-- This migration creates a comprehensive RBAC system with:
-- - Roles table with hierarchy support
-- - Permissions table with resource/action model
-- - Role-permissions junction table
-- - User-roles junction table with audit trail
-- - Role assignment audit logging
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- ROLES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  is_system_role BOOLEAN DEFAULT false,
  parent_role_id UUID REFERENCES roles(id) ON DELETE SET NULL,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_roles_slug ON roles(slug);
CREATE INDEX IF NOT EXISTS idx_roles_parent_role_id ON roles(parent_role_id);
CREATE INDEX IF NOT EXISTS idx_roles_priority ON roles(priority);

-- ============================================================================
-- PERMISSIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_permissions_slug ON permissions(slug);
CREATE INDEX IF NOT EXISTS idx_permissions_resource ON permissions(resource);
CREATE INDEX IF NOT EXISTS idx_permissions_action ON permissions(action);
CREATE INDEX IF NOT EXISTS idx_permissions_resource_action ON permissions(resource, action);

-- ============================================================================
-- ROLE_PERMISSIONS JUNCTION TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS role_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  granted BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(role_id, permission_id)
);

CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ============================================================================
-- USER_ROLES JUNCTION TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by UUID REFERENCES users(id),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  notes TEXT,
  UNIQUE(user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_is_active ON user_roles(is_active);
CREATE INDEX IF NOT EXISTS idx_user_roles_expires_at ON user_roles(expires_at);

-- ============================================================================
-- ROLE_ASSIGNMENTS_AUDIT TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS role_assignments_audit (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id),
  role_id UUID REFERENCES roles(id),
  action TEXT NOT NULL,
  performed_by UUID REFERENCES users(id),
  performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reason TEXT,
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_role_assignments_audit_user_id ON role_assignments_audit(user_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_audit_role_id ON role_assignments_audit(role_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_audit_performed_by ON role_assignments_audit(performed_by);
CREATE INDEX IF NOT EXISTS idx_role_assignments_audit_performed_at ON role_assignments_audit(performed_at);

-- ============================================================================
-- SEED DEFAULT ROLES
-- ============================================================================

INSERT INTO roles (name, slug, description, is_system_role, priority) VALUES
  ('Super Admin', 'super-admin', 'Full system access with all permissions', true, 100),
  ('Admin', 'admin', 'Administrative access to manage users, services, and content', true, 90),
  ('Moderator', 'moderator', 'Can moderate content and reviews', true, 70),
  ('Service Provider', 'service-provider', 'Can create and manage services', true, 50),
  ('User', 'user', 'Standard user with basic permissions', true, 10)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- SEED DEFAULT PERMISSIONS
-- ============================================================================

INSERT INTO permissions (name, slug, description, resource, action) VALUES
  -- Users permissions
  ('Create Users', 'users.create', 'Create new user accounts', 'users', 'create'),
  ('Read Users', 'users.read', 'View user information', 'users', 'read'),
  ('Update Users', 'users.update', 'Modify user information', 'users', 'update'),
  ('Delete Users', 'users.delete', 'Delete user accounts', 'users', 'delete'),
  ('Manage User Roles', 'users.manage_roles', 'Assign and remove user roles', 'users', 'manage_roles'),
  
  -- Services permissions
  ('Create Services', 'services.create', 'Create new services', 'services', 'create'),
  ('Read Services', 'services.read', 'View services', 'services', 'read'),
  ('Update Services', 'services.update', 'Modify services', 'services', 'update'),
  ('Delete Services', 'services.delete', 'Delete services', 'services', 'delete'),
  ('Moderate Services', 'services.moderate', 'Approve/reject services', 'services', 'moderate'),
  
  -- Categories permissions
  ('Create Categories', 'categories.create', 'Create new categories', 'categories', 'create'),
  ('Read Categories', 'categories.read', 'View categories', 'categories', 'read'),
  ('Update Categories', 'categories.update', 'Modify categories', 'categories', 'update'),
  ('Delete Categories', 'categories.delete', 'Delete categories', 'categories', 'delete'),
  
  -- Reviews permissions
  ('Read Reviews', 'reviews.read', 'View reviews', 'reviews', 'read'),
  ('Moderate Reviews', 'reviews.moderate', 'Approve/reject reviews', 'reviews', 'moderate'),
  ('Delete Reviews', 'reviews.delete', 'Delete reviews', 'reviews', 'delete'),
  
  -- Admin permissions
  ('Access Admin Dashboard', 'admin.dashboard', 'Access admin dashboard', 'admin', 'dashboard'),
  ('View System Stats', 'admin.stats', 'View system statistics', 'admin', 'stats'),
  ('Manage System Settings', 'admin.settings', 'Modify system settings', 'admin', 'settings')
ON CONFLICT (slug) DO NOTHING;

-- ============================================================================
-- ASSIGN PERMISSIONS TO ROLES
-- ============================================================================

-- Super Admin: All permissions
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT 
  r.id,
  p.id,
  true
FROM roles r
CROSS JOIN permissions p
WHERE r.slug = 'super-admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Admin: Most permissions except super-admin specific
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT 
  r.id,
  p.id,
  true
FROM roles r
CROSS JOIN permissions p
WHERE r.slug = 'admin'
  AND p.slug NOT IN ('users.manage_roles', 'admin.settings')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Moderator: Content moderation permissions
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT 
  r.id,
  p.id,
  true
FROM roles r
CROSS JOIN permissions p
WHERE r.slug = 'moderator'
  AND p.slug IN (
    'services.read', 'services.moderate',
    'reviews.read', 'reviews.moderate', 'reviews.delete',
    'categories.read'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- Service Provider: Service management permissions
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT 
  r.id,
  p.id,
  true
FROM roles r
CROSS JOIN permissions p
WHERE r.slug = 'service-provider'
  AND p.slug IN (
    'services.create', 'services.read', 'services.update',
    'categories.read',
    'reviews.read'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- User: Basic read permissions
INSERT INTO role_permissions (role_id, permission_id, granted)
SELECT 
  r.id,
  p.id,
  true
FROM roles r
CROSS JOIN permissions p
WHERE r.slug = 'user'
  AND p.slug IN (
    'services.read',
    'categories.read',
    'reviews.read',
    'users.read'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ============================================================================
-- MIGRATE EXISTING USER ROLES
-- ============================================================================

-- Map existing users.role to new user_roles table
INSERT INTO user_roles (user_id, role_id, is_active, notes)
SELECT 
  u.id,
  r.id,
  true,
  'Migrated from users.role column'
FROM users u
INNER JOIN roles r ON r.slug = CASE 
  WHEN u.role = 'super-admin' THEN 'super-admin'
  WHEN u.role = 'admin' THEN 'admin'
  WHEN u.role = 'host' THEN 'service-provider'
  ELSE 'user'
END
WHERE u.role IS NOT NULL
ON CONFLICT (user_id, role_id) DO NOTHING;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments_audit ENABLE ROW LEVEL SECURITY;

-- Roles: Public read, admin write
CREATE POLICY "Allow public read on roles" ON roles
  FOR SELECT USING (true);

CREATE POLICY "Allow admins to manage roles" ON roles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- Permissions: Public read, admin write
CREATE POLICY "Allow public read on permissions" ON permissions
  FOR SELECT USING (true);

CREATE POLICY "Allow admins to manage permissions" ON permissions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- User Roles: Users can read their own, admins can manage all
CREATE POLICY "Users can read their own roles" ON user_roles
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all user roles" ON user_roles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- Audit: Admins can read all
CREATE POLICY "Admins can read audit logs" ON role_assignments_audit
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user has permission
CREATE OR REPLACE FUNCTION user_has_permission(
  p_user_id UUID,
  p_permission_slug TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM user_roles ur
    INNER JOIN role_permissions rp ON rp.role_id = ur.role_id
    INNER JOIN permissions p ON p.id = rp.permission_id
    WHERE ur.user_id = p_user_id
      AND ur.is_active = true
      AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
      AND rp.granted = true
      AND p.slug = p_permission_slug
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has role
CREATE OR REPLACE FUNCTION user_has_role(
  p_user_id UUID,
  p_role_slug TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM user_roles ur
    INNER JOIN roles r ON r.id = ur.role_id
    WHERE ur.user_id = p_user_id
      AND ur.is_active = true
      AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
      AND r.slug = p_role_slug
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all user permissions
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id UUID)
RETURNS TABLE (
  permission_slug TEXT,
  permission_name TEXT,
  resource TEXT,
  action TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    p.slug,
    p.name,
    p.resource,
    p.action
  FROM user_roles ur
  INNER JOIN role_permissions rp ON rp.role_id = ur.role_id
  INNER JOIN permissions p ON p.id = rp.permission_id
  WHERE ur.user_id = p_user_id
    AND ur.is_active = true
    AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
    AND rp.granted = true
  ORDER BY p.resource, p.action;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- TRIGGER: Audit role assignments
-- ============================================================================

CREATE OR REPLACE FUNCTION audit_role_assignment()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO role_assignments_audit (user_id, role_id, action, performed_by, reason, metadata)
    VALUES (
      NEW.user_id,
      NEW.role_id,
      'assigned',
      NEW.assigned_by,
      NEW.notes,
      jsonb_build_object('is_active', NEW.is_active, 'expires_at', NEW.expires_at)
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.is_active != NEW.is_active THEN
      INSERT INTO role_assignments_audit (user_id, role_id, action, performed_by, reason, metadata)
      VALUES (
        NEW.user_id,
        NEW.role_id,
        CASE WHEN NEW.is_active THEN 'activated' ELSE 'deactivated' END,
        auth.uid(),
        NEW.notes,
        jsonb_build_object('old_is_active', OLD.is_active, 'new_is_active', NEW.is_active)
      );
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO role_assignments_audit (user_id, role_id, action, performed_by, metadata)
    VALUES (
      OLD.user_id,
      OLD.role_id,
      'removed',
      auth.uid(),
      jsonb_build_object('was_active', OLD.is_active)
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER audit_user_roles_changes
  AFTER INSERT OR UPDATE OR DELETE ON user_roles
  FOR EACH ROW
  EXECUTE FUNCTION audit_role_assignment();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE roles IS 'System roles with hierarchy support';
COMMENT ON TABLE permissions IS 'Granular permissions for resources and actions';
COMMENT ON TABLE role_permissions IS 'Junction table linking roles to permissions';
COMMENT ON TABLE user_roles IS 'Junction table linking users to roles with audit trail';
COMMENT ON TABLE role_assignments_audit IS 'Audit log for all role assignment changes';

COMMENT ON FUNCTION user_has_permission IS 'Check if user has a specific permission';
COMMENT ON FUNCTION user_has_role IS 'Check if user has a specific role';
COMMENT ON FUNCTION get_user_permissions IS 'Get all permissions for a user';

