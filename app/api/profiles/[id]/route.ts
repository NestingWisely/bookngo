/**
 * API routes for Profile operations by ID
 * GET /api/profiles/[id] - Get a profile by ID
 * PUT /api/profiles/[id] - Update a profile by ID
 * DELETE /api/profiles/[id] - Delete a profile by ID
 */

import { NextRequest, NextResponse } from 'next/server'
import { getProfile, updateProfile, deleteProfile } from '@/lib/supabase/crud'
import { profileUpdateSchema } from '@/lib/validations/schemas'
import { createClient } from '@/lib/supabase/server'

// GET /api/profiles/[id] - Get a profile by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params
    const profile = await getProfile(id)

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }

    // Only allow users to get their own profile
    if (profile.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    return NextResponse.json(profile)
  } catch (error: any) {
    console.error('Error in GET /api/profiles/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT /api/profiles/[id] - Update a profile by ID
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params
    const body = await request.json()

    // Validate request body
    const validationResult = profileUpdateSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Check if profile exists and belongs to user
    const existingProfile = await getProfile(id)
    if (!existingProfile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }

    if (existingProfile.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    // Include all values including null (needed to clear avatar_image_id or cover_image_id)
    // Only exclude undefined values
    const updateData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== undefined) {
        updateData[key] = value
      }
    }

    const profile = await updateProfile(id, updateData)

    if (!profile) {
      // If updateProfile returns null, it could mean:
      // 1. The profile doesn't exist (shouldn't happen since we checked above)
      // 2. The update failed silently
      // 3. The fetch after update failed
      // Try to fetch the profile to see if the update actually succeeded
      const updatedProfile = await getProfile(id)
      if (updatedProfile) {
        // Update succeeded but fetch in updateProfile failed, return the fetched profile
        return NextResponse.json(updatedProfile)
      }
      
      return NextResponse.json(
        { error: 'Failed to update profile. The profile may not exist or the update failed.' },
        { status: 500 }
      )
    }

    return NextResponse.json(profile)
  } catch (error: any) {
    console.error('Error in PUT /api/profiles/[id]:', error)
    return NextResponse.json(
      { 
        error: 'Internal server error',
        details: error.message || 'Unknown error occurred'
      },
      { status: 500 }
    )
  }
}

// DELETE /api/profiles/[id] - Delete a profile by ID
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    // Check if profile exists and belongs to user
    const existingProfile = await getProfile(id)
    if (!existingProfile) {
      return NextResponse.json(
        { error: 'Profile not found' },
        { status: 404 }
      )
    }

    if (existingProfile.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      )
    }

    const success = await deleteProfile(id)

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to delete profile' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error in DELETE /api/profiles/[id]:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

