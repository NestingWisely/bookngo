/**
 * API routes for Host operations by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import {
  getHost,
  updateHost,
  deleteHost,
} from '@/lib/supabase/crud'
import { hostUpdateSchema } from '@/lib/validations/schemas'

// GET /api/hosts/[id] - Get a host by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Host ID is required' },
        { status: 400 }
      )
    }

    const host = await getHost(id)

    if (!host) {
      return NextResponse.json({ error: 'Host not found' }, { status: 404 })
    }

    return NextResponse.json(host)
  } catch (error: any) {
    console.error('Error in GET /api/hosts/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/hosts/[id] - Update a host
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Host ID is required' },
        { status: 400 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = hostUpdateSchema.safeParse(body)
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

    const host = await updateHost(id, updateData)

    if (!host) {
      return NextResponse.json(
        { error: 'Failed to update host' },
        { status: 500 }
      )
    }

    return NextResponse.json(host)
  } catch (error: any) {
    console.error('Error in PUT /api/hosts/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE /api/hosts/[id] - Delete a host
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Host ID is required' },
        { status: 400 }
      )
    }

    const success = await deleteHost(id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete host' },
        { status: 500 }
      )
    }

    return NextResponse.json({ message: 'Host deleted successfully' })
  } catch (error: any) {
    console.error('Error in DELETE /api/hosts/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

