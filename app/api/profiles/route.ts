/**
 * API routes for Profile CRUD operations
 * GET /api/profiles - Get profiles (with optional user_id filter)
 * POST /api/profiles - Create a new profile
 */

import { NextRequest, NextResponse } from 'next/server'
import { createProfile, getProfileByUserId } from '@/lib/supabase/crud'
import { profileSchema } from '@/lib/validations/schemas'
import { createClient } from '@/lib/supabase/server'

// GET /api/profiles - Get profiles
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')

    // If user_id is provided, get profile by user_id
    if (userId) {
      // Only allow users to get their own profile
      if (userId !== user.id) {
        return NextResponse.json(
          { error: 'Forbidden' },
          { status: 403 }
        )
      }

      const profile = await getProfileByUserId(userId)
      if (!profile) {
        return NextResponse.json(
          { error: 'Profile not found' },
          { status: 404 }
        )
      }
      return NextResponse.json(profile)
    }

    // Otherwise return current user's profile
    const profile = await getProfileByUserId(user.id)
    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(profile)
  } catch (error: any) {
    console.error('Error in GET /api/profiles:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/profiles - Create a new profile
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()

    // Validate request body
    const validationResult = profileSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Ensure user can only create their own profile
    if (validationResult.data.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    // Check if profile already exists
    const existingProfile = await getProfileByUserId(user.id)
    if (existingProfile) {
      return NextResponse.json(
        { error: 'Profile already exists' },
        { status: 409 }
      )
    }

    // Filter out null values to match the expected type
    const profileData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        profileData[key] = value
      }
    }

    const profile = await createProfile(profileData)

    if (!profile) {
      return NextResponse.json(
        { error: 'Failed to create profile' },
        { status: 500 }
      )
    }

    return NextResponse.json(profile, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/profiles:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

