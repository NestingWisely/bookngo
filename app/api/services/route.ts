/**
 * API routes for Service CRUD operations
 * POST /api/services - Create a new service
 * GET /api/services - Get all services (optional query params)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createService } from '@/lib/supabase/crud'
import { getServices, getServicesPaginated } from '@/lib/supabase/queries'
import { serviceSchema } from '@/lib/validations/schemas'
import { createClient } from '@/lib/supabase/server'

// GET /api/services - Get all services with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get('category_id') || undefined
    const categorySlug = searchParams.get('category') || undefined
    const userId = searchParams.get('user_id') || undefined
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '12')
    const search = searchParams.get('search') || ''

    // If no pagination params, use legacy getServices for backward compatibility
    if (!searchParams.has('page') && !searchParams.has('limit') && !searchParams.has('search') && !categorySlug) {
      const services = await getServices(categoryId)
      return NextResponse.json(services)
    }

    const supabase = await createClient()
    let resolvedCategoryId = categoryId

    // Convert category slug to category_id if slug is provided
    if (categorySlug && !categoryId) {
      const { data: categoryData, error: categoryError } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', categorySlug)
        .single()

      if (categoryError) {
        // PGRST116 means "not found" (0 rows) - return empty result
        if (categoryError.code === 'PGRST116') {
          return NextResponse.json({
            services: [],
            pagination: {
              page,
              limit,
              total: 0,
              totalPages: 0,
            },
          })
        }
        console.error('Error fetching category by slug:', categoryError)
        return NextResponse.json(
          { error: 'Failed to fetch category' },
          { status: 500 }
        )
      }

      if (categoryData) {
        resolvedCategoryId = categoryData.id
      }
    }

    // Use paginated query with full transformations
    const result = await getServicesPaginated({
      categoryId: resolvedCategoryId,
      userId,
      page,
      limit,
      search: search.trim() !== '' ? search : undefined,
    })

    return NextResponse.json({
      services: result.services,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    })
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
        { error: 'Validation error', details: validationResult.error.issues },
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
