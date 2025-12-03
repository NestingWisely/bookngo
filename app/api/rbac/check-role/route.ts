/**
 * API route to check if current user has a specific role
 * GET /api/rbac/check-role?role=admin
 */

import { NextRequest, NextResponse } from 'next/server'
import { hasRole } from '@/lib/rbac/permissions'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { hasRole: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    if (!role) {
      return NextResponse.json(
        { hasRole: false, error: 'Role parameter required' },
        { status: 400 }
      )
    }

    const hasRoleCheck = await hasRole(user.id, role)

    return NextResponse.json({ hasRole: hasRoleCheck })
  } catch (error: any) {
    console.error('Error in GET /api/rbac/check-role:', error)
    return NextResponse.json(
      { hasRole: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

