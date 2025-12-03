-- Migration: Update RLS policies to use RBAC instead of users.role
-- This removes backward compatibility with the old role system

-- Update messages RLS policy to use RBAC
DROP POLICY IF EXISTS "Admins can manage all messages" ON messages;

CREATE POLICY "Admins can manage all messages"
  ON messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- Update user_verifications RLS policy to use RBAC
DROP POLICY IF EXISTS "Admins can manage all verifications" ON user_verifications;

CREATE POLICY "Admins can manage all verifications"
  ON user_verifications FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      INNER JOIN roles r ON r.id = ur.role_id
      WHERE ur.user_id = auth.uid()
        AND ur.is_active = true
        AND (ur.expires_at IS NULL OR ur.expires_at > NOW())
        AND r.slug IN ('super-admin', 'admin')
    )
  );

-- Add comment
COMMENT ON POLICY "Admins can manage all messages" ON messages IS 'Updated to use enterprise RBAC system';
COMMENT ON POLICY "Admins can manage all verifications" ON user_verifications IS 'Updated to use enterprise RBAC system';

