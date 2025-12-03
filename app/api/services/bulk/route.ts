/**
 * API routes for bulk service operations
 * POST /api/services/bulk - Bulk delete or update services
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

// POST /api/services/bulk - Bulk operations (delete, update)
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

    const body = await request.json()
    const { action, serviceIds, data } = body

    if (!action || !serviceIds || !Array.isArray(serviceIds) || serviceIds.length === 0) {
      return NextResponse.json(
        { error: 'Invalid request. action and serviceIds array required.' },
        { status: 400 }
      )
    }

    if (action === 'delete') {
      // Bulk delete
      const { error } = await adminSupabase
        .from('services')
        .delete()
        .in('id', serviceIds)

      if (error) {
        console.error('Error bulk deleting services:', error)
        return NextResponse.json(
          { error: 'Failed to delete services' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        message: `Successfully deleted ${serviceIds.length} service(s)`,
        count: serviceIds.length,
      })
    }

    if (action === 'update' && data) {
      // Bulk update
      const { error } = await adminSupabase
        .from('services')
        .update(data)
        .in('id', serviceIds)

      if (error) {
        console.error('Error bulk updating services:', error)
        return NextResponse.json(
          { error: 'Failed to update services' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        message: `Successfully updated ${serviceIds.length} service(s)`,
        count: serviceIds.length,
      })
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "delete" or "update".' },
      { status: 400 }
    )
  } catch (error: any) {
    console.error('Error in POST /api/services/bulk:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

