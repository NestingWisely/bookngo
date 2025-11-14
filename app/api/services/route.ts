/**
 * API routes for Service CRUD operations
 * POST /api/services - Create a new service
 * GET /api/services - Get all services (optional query params)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createService } from '@/lib/supabase/crud'
import { getServices } from '@/lib/supabase/queries'
import { serviceSchema } from '@/lib/validations/schemas'

// GET /api/services - Get all services
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get('category_id') || undefined

    const services = await getServices(categoryId)

    return NextResponse.json(services)
  } catch (error: any) {
    console.error('Error in GET /api/services:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/services - Create a new service
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = serviceSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const serviceData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        serviceData[key] = value
      }
    }

    const service = await createService(serviceData)

    if (!service) {
      return NextResponse.json(
        { error: 'Failed to create service' },
        { status: 500 }
      )
    }

    return NextResponse.json(service, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/services:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
