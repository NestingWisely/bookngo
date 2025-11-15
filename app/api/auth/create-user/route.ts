/**
 * API route for creating auth users (admin only)
 * POST /api/auth/create-user - Create a new auth user
 */

import { NextRequest, NextResponse } from 'next/server'
import { createAuthUser } from '@/lib/supabase/auth-helpers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, user_metadata } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    const userId = await createAuthUser(email, password, user_metadata)

    if (!userId) {
      return NextResponse.json(
        { error: 'Failed to create auth user' },
        { status: 500 }
      )
    }

    return NextResponse.json({ userId }, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/auth/create-user:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

