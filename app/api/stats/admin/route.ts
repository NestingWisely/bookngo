/**
 * API route for admin dashboard stats
 * GET /api/stats/admin - Get system-wide stats for admin dashboard
 */

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requirePermission } from '@/lib/rbac/permissions'
import { PERMISSIONS } from '@/types/rbac-constants'

export async function GET(request: NextRequest) {
  try {
    // Check permission using enterprise RBAC system
    const auth = await requirePermission(PERMISSIONS.ADMIN_STATS)
    if (!auth) {
      return NextResponse.json(
        { error: 'Forbidden - Admin stats access required' },
        { status: 403 }
      )
    }

    const adminSupabase = createAdminClient()

    // Get total users count
    const { count: usersCount, error: usersError } = await adminSupabase
      .from('users')
      .select('*', { count: 'exact', head: true })

    // Get total services count
    const { count: servicesCount, error: servicesError } = await adminSupabase
      .from('services')
      .select('*', { count: 'exact', head: true })

    // Get active services count
    const { count: activeServicesCount, error: activeServicesError } = await adminSupabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')

    // Get recent activity (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const { count: recentUsersCount, error: recentUsersError } = await adminSupabase
      .from('users')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo.toISOString())

    const { count: recentServicesCount, error: recentServicesError } = await adminSupabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', sevenDaysAgo.toISOString())

    return NextResponse.json({
      users: usersCount || 0,
      services: servicesCount || 0,
      activeServices: activeServicesCount || 0,
      recentUsers: recentUsersCount || 0,
      recentServices: recentServicesCount || 0,
    })
  } catch (error: any) {
    console.error('Error in GET /api/stats/admin:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

