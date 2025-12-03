/**
 * API routes for User CRUD operations
 * GET /api/users - List all users with pagination and filtering
 * POST /api/users - Create a new user
 */

import { NextRequest, NextResponse } from 'next/server'
import { createUser, getUserByEmail } from '@/lib/supabase/crud'
import { userSchema } from '@/lib/validations/schemas'
import { createClient } from '@/lib/supabase/server'

// GET /api/users - Get all users with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const offset = (page - 1) * limit

    const supabase = await createClient()

    let query = supabase
      .from('users')
      .select('id, first_name, last_name, email, role, created_at, updated_at', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Apply search filter
    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`
      )
    }

    // Apply role filter if provided
    const role = searchParams.get('role')
    if (role) {
      query = query.eq('role', role)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error('Error fetching users:', error)
      return NextResponse.json(
        { error: 'Failed to fetch users' },
        { status: 500 }
      )
    }

    // Fetch avatar URLs from profiles for users
    if (data && data.length > 0) {
      const userIds = data.map((u: any) => u.id)
      const { data: profiles } = await supabase
        .from('profiles')
        .select(`
          user_id,
          avatar_image_id,
          avatar_image:images(url)
        `)
        .in('user_id', userIds)
      
      if (profiles) {
        const profileMap = new Map(profiles.map((p: any) => [p.user_id, p]))
        data.forEach((user: any) => {
          const profile = profileMap.get(user.id)
          if (profile?.avatar_image?.url) {
            user.avatar_url = profile.avatar_image.url
          } else if (profile?.avatar_image_id) {
            // Fallback: fetch directly if join didn't work
            // This shouldn't happen but provides safety
          }
        })
      }
    }

    return NextResponse.json({
      users: data || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    })
  } catch (error: any) {
    console.error('Error in GET /api/users:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = userSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await getUserByEmail(validationResult.data.email)
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      )
    }

    // Note: phone and location are now in profiles table, not users table
    const user = await createUser(validationResult.data)

    if (!user) {
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      )
    }

    return NextResponse.json(user, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/users:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

