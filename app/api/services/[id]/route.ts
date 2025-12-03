/**
 * API routes for Service operations by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import { getService } from '@/lib/supabase/queries'
import { updateService, deleteService } from '@/lib/supabase/crud'
import { serviceUpdateSchema } from '@/lib/validations/schemas'

// GET /api/services/[id] - Get a service by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Service ID is required' },
        { status: 400 }
      )
    }

    const service = await getService(id)

    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(service)
  } catch (error: any) {
    console.error('Error in GET /api/services/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/services/[id] - Update a service
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Service ID is required' },
        { status: 400 }
      )
    }

    // Check authentication
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized - You must be logged in to update a service' },
        { status: 401 }
      )
    }

    // Check ownership - fetch the service to verify user owns it
    const service = await getService(id)
    if (!service) {
      return NextResponse.json(
        { error: 'Service not found' },
        { status: 404 }
      )
    }

    if (service.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden - You do not have permission to update this service' },
        { status: 403 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = serviceUpdateSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const updateData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        updateData[key] = value
      }
    }

    const updatedService = await updateService(id, updateData)

    if (!updatedService) {
      return NextResponse.json(
        { error: 'Failed to update service' },
        { status: 500 }
      )
    }

    return NextResponse.json(updatedService)
  } catch (error: any) {
    console.error('Error in PUT /api/services/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/services/[id] - Delete a service
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Service ID is required' },
        { status: 400 }
      )
    }

    const success = await deleteService(id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete service' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Service deleted successfully' })
  } catch (error: any) {
    console.error('Error in DELETE /api/services/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

