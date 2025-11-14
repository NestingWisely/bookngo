/**
 * API routes for Service Package operations by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  updateServicePackage,
  deleteServicePackage,
} from '@/lib/supabase/crud'
import { servicePackageUpdateSchema } from '@/lib/validations/schemas'

// PUT /api/packages/[id] - Update a service package
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Package ID is required' },
        { status: 400 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = servicePackageUpdateSchema.safeParse(body)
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

    const packageData = await updateServicePackage(id, updateData)

    if (!packageData) {
      return NextResponse.json(
        { error: 'Failed to update service package' },
        { status: 500 }
      )
    }

    return NextResponse.json(packageData)
  } catch (error: any) {
    console.error('Error in PUT /api/packages/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/packages/[id] - Delete a service package
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Package ID is required' },
        { status: 400 }
      )
    }

    const success = await deleteServicePackage(id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete service package' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Service package deleted successfully' })
  } catch (error: any) {
    console.error('Error in DELETE /api/packages/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

