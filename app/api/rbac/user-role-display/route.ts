/**
 * API route to get current user's role display name
 * GET /api/rbac/user-role-display
 */

import { NextRequest, NextResponse } from 'next/server'
import { getUserRoleDisplayName } from '@/lib/rbac/get-user-primary-role'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { roleDisplay: null, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const roleDisplay = await getUserRoleDisplayName(user.id)

    return NextResponse.json({ roleDisplay })
  } catch (error: any) {
    console.error('Error in GET /api/rbac/user-role-display:', error)
    return NextResponse.json(
      { roleDisplay: null, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

