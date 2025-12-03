/**
 * API routes for Service Package CRUD operations
 * POST /api/packages - Create a new service package
 * GET /api/packages - Get service packages by service_id
 */

import { NextRequest, NextResponse } from 'next/server'
import { createServicePackage } from '@/lib/supabase/crud'
import { getServicePackages } from '@/lib/supabase/queries'
import { servicePackageSchema } from '@/lib/validations/schemas'

// GET /api/packages - Get service packages by service_id
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const serviceId = searchParams.get('service_id')

    if (!serviceId) {
      return NextResponse.json(
        { error: 'service_id query parameter is required' },
        { status: 400 }
      )
    }

    const packages = await getServicePackages(serviceId)

    return NextResponse.json(packages)
  } catch (error: any) {
    console.error('Error in GET /api/packages:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/packages - Create a new service package
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = servicePackageSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const packageDataInput: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        packageDataInput[key] = value
      }
    }

    const packageData = await createServicePackage(packageDataInput)

    if (!packageData) {
      return NextResponse.json(
        { error: 'Failed to create service package' },
        { status: 500 }
      )
    }

    return NextResponse.json(packageData, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/packages:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
