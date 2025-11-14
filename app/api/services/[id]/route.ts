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

    const body = await request.json()

    // Validate request body
    const validationResult = serviceUpdateSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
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

    const service = await updateService(id, updateData)

    if (!service) {
      return NextResponse.json(
        { error: 'Failed to update service' },
        { status: 500 }
      )
    }

    return NextResponse.json(service)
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

