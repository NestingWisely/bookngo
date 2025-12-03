/**
 * API routes for bulk user operations
 * POST /api/users/bulk - Bulk delete or update users
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// POST /api/users/bulk - Bulk operations (delete, update)
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const adminSupabase = createAdminClient()
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check admin permission using enterprise RBAC
    const { requireAdmin } = await import('@/lib/rbac/permissions')
    const adminAuth = await requireAdmin()
    if (!adminAuth) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { action, userIds, data } = body

    if (!action || !userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request. action and userIds array required.' },
        { status: 400 }
      )
    }

    if (action === 'delete') {
      // Bulk delete
      const { error } = await adminSupabase
        .from('users')
        .delete()
        .in('id', userIds)

      if (error) {
        console.error('Error bulk deleting users:', error)
        return NextResponse.json(
          { error: 'Failed to delete users' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        message: `Successfully deleted ${userIds.length} user(s)`,
        count: userIds.length,
      })
    }

    if (action === 'update' && data) {
      // Bulk update
      const { error } = await adminSupabase
        .from('users')
        .update(data)
        .in('id', userIds)

      if (error) {
        console.error('Error bulk updating users:', error)
        return NextResponse.json(
          { error: 'Failed to update users' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        message: `Successfully updated ${userIds.length} user(s)`,
        count: userIds.length,
      })
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "delete" or "update".' },
      { status: 400 }
    )
  } catch (error: any) {
    console.error('Error in POST /api/users/bulk:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

