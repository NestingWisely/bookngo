/**
 * API routes for Qualification CRUD operations
 * POST /api/qualifications - Create a new qualification
 * GET /api/qualifications - Get qualifications by host_id
 */

import { NextRequest, NextResponse } from 'next/server'
import { createQualification } from '@/lib/supabase/crud'
import { getQualifications } from '@/lib/supabase/queries'
import { qualificationSchema } from '@/lib/validations/schemas'

// GET /api/qualifications - Get qualifications by host_id
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const hostId = searchParams.get('host_id')

    if (!hostId) {
      return NextResponse.json(
        { error: 'host_id query parameter is required' },
        { status: 400 }
      )
    }

    const qualifications = await getQualifications(hostId)

    return NextResponse.json(qualifications)
  } catch (error: any) {
    console.error('Error in GET /api/qualifications:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/qualifications - Create a new qualification
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = qualificationSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const qualificationData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        qualificationData[key] = value
      }
    }

    const qualification = await createQualification(qualificationData)

    if (!qualification) {
      return NextResponse.json(
        { error: 'Failed to create qualification' },
        { status: 500 }
      )
    }

    return NextResponse.json(qualification, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/qualifications:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
