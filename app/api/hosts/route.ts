/**
 * API routes for Host CRUD operations
 * POST /api/hosts - Create a new host
 * GET /api/hosts - Get all hosts (optional query params)
 */

import { NextRequest, NextResponse } from 'next/server'
import { createHost } from '@/lib/supabase/crud'
import { getHosts } from '@/lib/supabase/queries'
import { hostSchema } from '@/lib/validations/schemas'

// GET /api/hosts - Get all hosts
export async function GET(request: NextRequest) {
  try {
    const hosts = await getHosts()

    return NextResponse.json(hosts)
  } catch (error: any) {
    console.error('Error in GET /api/hosts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/hosts - Create a new host
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = hostSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const hostData: any = {}
    for (const [key, value] of Object.entries(validationResult.data)) {
      if (value !== null) {
        hostData[key] = value
      }
    }

    const host = await createHost(hostData)

    if (!host) {
      return NextResponse.json(
        { error: 'Failed to create host' },
        { status: 500 }
      )
    }

    return NextResponse.json(host, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/hosts:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
