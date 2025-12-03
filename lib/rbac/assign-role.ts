/**
 * Role Assignment Functions
 * Enterprise-grade role management with audit trail
 */

import { createAdminClient } from '@/lib/supabase/admin'
import type { RoleSlug } from '@/types/rbac'

export interface AssignRoleOptions {
  assignedBy?: string
  expiresAt?: Date
  notes?: string
}

/**
 * Assign a role to a user
 * Automatically creates audit log entry
 */
export async function assignRole(
  userId: string,
  roleSlug: RoleSlug | string,
  options: AssignRoleOptions = {}
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient()

    // Get role ID from slug
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('slug', roleSlug)
      .single()

    if (roleError || !role) {
      return {
        success: false,
        error: `Role '${roleSlug}' not found`,
      }
    }

    // Check if user already has this role
    const { data: existing } = await supabase
      .from('user_roles')
      .select('id')
      .eq('user_id', userId)
      .eq('role_id', role.id)
      .single()

    if (existing) {
      // Update existing role assignment
      const { error: updateError } = await supabase
        .from('user_roles')
        .update({
          is_active: true,
          expires_at: options.expiresAt?.toISOString() || null,
          notes: options.notes,
        })
        .eq('id', existing.id)

      if (updateError) {
        return {
          success: false,
          error: updateError.message,
        }
      }
    } else {
      // Create new role assignment
      const { error: insertError } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role_id: role.id,
          assigned_by: options.assignedBy,
          expires_at: options.expiresAt?.toISOString() || null,
          notes: options.notes,
          is_active: true,
        })

      if (insertError) {
        return {
          success: false,
          error: insertError.message,
        }
      }
    }

    return { success: true }
  } catch (error: any) {
    console.error('Error assigning role:', error)
    return {
      success: false,
      error: error.message || 'Unknown error',
    }
  }
}

/**
 * Remove a role from a user
 * Creates audit log entry
 */
export async function removeRole(
  userId: string,
  roleSlug: RoleSlug | string,
  removedBy?: string,
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient()

    // Get role ID from slug
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('slug', roleSlug)
      .single()

    if (roleError || !role) {
      return {
        success: false,
        error: `Role '${roleSlug}' not found`,
      }
    }

    // Delete role assignment (trigger will create audit log)
    const { error: deleteError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId)
      .eq('role_id', role.id)

    if (deleteError) {
      return {
        success: false,
        error: deleteError.message,
      }
    }

    return { success: true }
  } catch (error: any) {
    console.error('Error removing role:', error)
    return {
      success: false,
      error: error.message || 'Unknown error',
    }
  }
}

/**
 * Deactivate a role (without deleting it)
 * Useful for temporary suspensions
 */
export async function deactivateRole(
  userId: string,
  roleSlug: RoleSlug | string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient()

    // Get role ID from slug
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('slug', roleSlug)
      .single()

    if (roleError || !role) {
      return {
        success: false,
        error: `Role '${roleSlug}' not found`,
      }
    }

    // Update role assignment
    const { error: updateError } = await supabase
      .from('user_roles')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('role_id', role.id)

    if (updateError) {
      return {
        success: false,
        error: updateError.message,
      }
    }

    return { success: true }
  } catch (error: any) {
    console.error('Error deactivating role:', error)
    return {
      success: false,
      error: error.message || 'Unknown error',
    }
  }
}

/**
 * Activate a previously deactivated role
 */
export async function activateRole(
  userId: string,
  roleSlug: RoleSlug | string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createAdminClient()

    // Get role ID from slug
    const { data: role, error: roleError } = await supabase
      .from('roles')
      .select('id')
      .eq('slug', roleSlug)
      .single()

    if (roleError || !role) {
      return {
        success: false,
        error: `Role '${roleSlug}' not found`,
      }
    }

    // Update role assignment
    const { error: updateError } = await supabase
      .from('user_roles')
      .update({ is_active: true })
      .eq('user_id', userId)
      .eq('role_id', role.id)

    if (updateError) {
      return {
        success: false,
        error: updateError.message,
      }
    }

    return { success: true }
  } catch (error: any) {
    console.error('Error activating role:', error)
    return {
      success: false,
      error: error.message || 'Unknown error',
    }
  }
}

