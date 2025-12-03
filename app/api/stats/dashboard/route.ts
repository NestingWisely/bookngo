/**
 * API route for user dashboard stats
 * GET /api/stats/dashboard - Get stats for the current user's dashboard
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get user's services count
    const { count: listingsCount, error: listingsError } = await supabase
      .from('services')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    // Get total reviews count for user's services
    const { data: services, error: servicesError } = await supabase
      .from('services')
      .select('review_count, rating')
      .eq('user_id', user.id)

    let totalReviews = 0
    let totalRating = 0
    let ratedServices = 0

    if (services && !servicesError) {
      services.forEach(service => {
        if (service.review_count) {
          totalReviews += service.review_count
        }
        if (service.rating) {
          totalRating += service.rating
          ratedServices++
        }
      })
    }

    const averageRating = ratedServices > 0 ? totalRating / ratedServices : null

    // TODO: Get bookings count when bookings table is implemented
    const bookingsCount = 0

    // Get response rate and time (placeholder for now)
    const responseRate = 95 // TODO: Calculate from actual data
    const responseTime = 2 // TODO: Calculate from actual data (in hours)

    return NextResponse.json({
      totalServices: listingsCount || 0,
      totalReviews: totalReviews,
      totalBookings: bookingsCount,
      averageRating: averageRating ? parseFloat(averageRating.toFixed(1)) : 0,
      responseRate,
      responseTime,
    })
  } catch (error: any) {
    console.error('Error in GET /api/stats/dashboard:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

