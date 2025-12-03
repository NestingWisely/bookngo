/**
 * API route to check if current user has any of the specified roles
 * POST /api/rbac/check-roles
 * Body: { roleSlugs: ['admin', 'moderator'] }
 */

import { NextRequest, NextResponse } from 'next/server'
import { hasAnyRole } from '@/lib/rbac/permissions'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { hasAnyRole: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { roleSlugs } = body

    if (!roleSlugs || !Array.isArray(roleSlugs)) {
      return NextResponse.json(
        { hasAnyRole: false, error: 'roleSlugs array required' },
        { status: 400 }
      )
    }

    const hasAny = await hasAnyRole(user.id, roleSlugs)

    return NextResponse.json({ hasAnyRole: hasAny })
  } catch (error: any) {
    console.error('Error in POST /api/rbac/check-roles:', error)
    return NextResponse.json(
      { hasAnyRole: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

