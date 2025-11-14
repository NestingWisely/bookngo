/**
 * API routes for Qualification operations by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  updateQualification,
  deleteQualification,
} from '@/lib/supabase/crud'
import { qualificationUpdateSchema } from '@/lib/validations/schemas'

// PUT /api/qualifications/[id] - Update a qualification
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Qualification ID is required' },
        { status: 400 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = qualificationUpdateSchema.safeParse(body)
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

    const qualification = await updateQualification(id, updateData)

    if (!qualification) {
      return NextResponse.json(
        { error: 'Failed to update qualification' },
        { status: 500 }
      )
    }

    return NextResponse.json(qualification)
  } catch (error: any) {
    console.error('Error in PUT /api/qualifications/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/qualifications/[id] - Delete a qualification
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Qualification ID is required' },
        { status: 400 }
      )
    }

    const success = await deleteQualification(id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete qualification' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Qualification deleted successfully' })
  } catch (error: any) {
    console.error('Error in DELETE /api/qualifications/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

