/**
 * API route to check if current user has a specific permission
 * GET /api/rbac/check-permission?permission=users.delete
 */

import { NextRequest, NextResponse } from 'next/server'
import { hasPermission } from '@/lib/rbac/permissions'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { hasPermission: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const permission = searchParams.get('permission')

    if (!permission) {
      return NextResponse.json(
        { hasPermission: false, error: 'Permission parameter required' },
        { status: 400 }
      )
    }

    const hasPerm = await hasPermission(user.id, permission)

    return NextResponse.json({ hasPermission: hasPerm })
  } catch (error: any) {
    console.error('Error in GET /api/rbac/check-permission:', error)
    return NextResponse.json(
      { hasPermission: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

