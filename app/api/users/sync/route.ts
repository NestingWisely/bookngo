/**
 * API route to sync a user from auth.users to public.users
 * This handles cases where a user exists in auth.users but not in public.users
 */

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { getUser } from '@/lib/supabase/crud'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()

    if (!authUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user already exists in public.users
    const existingUser = await getUser(authUser.id)
    if (existingUser) {
      return NextResponse.json(existingUser)
    }

    // Get user metadata from auth.users
    const adminClient = createAdminClient()
    const { data: adminUser, error: adminError } = await adminClient.auth.admin.getUserById(authUser.id)

    if (adminError || !adminUser) {
      return NextResponse.json(
        { error: 'Failed to fetch user from auth.users' },
        { status: 500 }
      )
    }

    // Extract user data
    const email = adminUser.user.email || ''
    const emailParts = email.split('@')[0].split('.')
    const firstName = adminUser.user.user_metadata?.first_name || emailParts[0] || 'User'
    const lastName = adminUser.user.user_metadata?.last_name || 
      (emailParts.length > 1 ? emailParts[emailParts.length - 1] : 'User')

    // Insert user into public.users using admin client for bypassing RLS
    const { data: newUser, error: insertError } = await adminClient
      .from('users')
      .insert({
        id: authUser.id,
        first_name: firstName,
        last_name: lastName,
        email: email,
      })
      .select()
      .single()

    if (insertError || !newUser) {
      // If error is due to conflict, try fetching the user again
      if (insertError?.code === '23505' || insertError?.message?.includes('duplicate')) {
        const fetchedUser = await getUser(authUser.id)
        if (fetchedUser) {
          return NextResponse.json(fetchedUser)
        }
      }
      console.error('Error syncing user:', insertError)
      return NextResponse.json(
        { error: 'Failed to sync user', details: insertError?.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      id: newUser.id,
      first_name: newUser.first_name,
      last_name: newUser.last_name,
      email: newUser.email,
      created_at: newUser.created_at,
      updated_at: newUser.updated_at,
    })
  } catch (error: any) {
    console.error('Error in POST /api/users/sync:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}

