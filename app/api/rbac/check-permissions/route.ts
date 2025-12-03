/**
 * API route to check if current user has any of the specified permissions
 * POST /api/rbac/check-permissions
 * Body: { permissionSlugs: ['users.create', 'users.delete'] }
 */

import { NextRequest, NextResponse } from 'next/server'
import { hasAnyPermission } from '@/lib/rbac/permissions'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { hasAnyPermission: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { permissionSlugs } = body

    if (!permissionSlugs || !Array.isArray(permissionSlugs)) {
      return NextResponse.json(
        { hasAnyPermission: false, error: 'permissionSlugs array required' },
        { status: 400 }
      )
    }

    const hasAny = await hasAnyPermission(user.id, permissionSlugs)

    return NextResponse.json({ hasAnyPermission: hasAny })
  } catch (error: any) {
    console.error('Error in POST /api/rbac/check-permissions:', error)
    return NextResponse.json(
      { hasAnyPermission: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

