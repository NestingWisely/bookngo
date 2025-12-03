/**
 * API route for host replies to reviews
 * PUT /api/reviews/[id]/reply - Add or update a host reply to a review
 */

import { NextRequest, NextResponse } from 'next/server'
import { addHostReply } from '@/lib/supabase/crud'
import { hostReplySchema } from '@/lib/validations/schemas'

// PUT /api/reviews/[id]/reply - Add or update a host reply
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'Review ID is required' },
        { status: 400 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = hostReplySchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    const review = await addHostReply(id, validationResult.data.host_reply)

    if (!review) {
      return NextResponse.json(
        { error: 'Failed to add host reply' },
        { status: 500 }
      )
    }

    return NextResponse.json(review)
  } catch (error: any) {
    console.error('Error in PUT /api/reviews/[id]/reply:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

