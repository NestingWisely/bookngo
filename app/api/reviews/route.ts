/**
 * API routes for Review CRUD operations
 * POST /api/reviews - Create a new review
 * GET /api/reviews - Get reviews by service_id
 */

import { NextRequest, NextResponse } from 'next/server'
import { createReview } from '@/lib/supabase/crud'
import { getReviews } from '@/lib/supabase/queries'
import { reviewSchema } from '@/lib/validations/schemas'

// GET /api/reviews - Get reviews by service_id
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

    const reviews = await getReviews(serviceId)

    return NextResponse.json(reviews)
  } catch (error: any) {
    console.error('Error in GET /api/reviews:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/reviews - Create a new review
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = reviewSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const reviewData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        reviewData[key] = value
      }
    }

    const review = await createReview(reviewData)

    if (!review) {
      return NextResponse.json(
        { error: 'Failed to create review' },
        { status: 500 }
      )
    }

    return NextResponse.json(review, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/reviews:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
