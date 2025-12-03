/**
 * API route for admin dashboard stats
 * GET /api/stats/admin - Get system-wide stats for admin dashboard
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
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

    // Check admin role
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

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

