/**
 * API routes for Host CRUD operations
 * DEPRECATED: Host CRUD operations have been removed. Use User CRUD operations instead.
 * This endpoint is kept for backward compatibility but returns an error.
 */

import { NextRequest, NextResponse } from 'next/server'

// GET /api/hosts - Get all hosts
export async function GET(request: NextRequest) {
  return NextResponse.json(
    { 
      error: 'Host endpoints are deprecated',
      message: 'Host CRUD operations have been removed. Use User CRUD operations instead.'
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  )
}

// POST /api/hosts - Create a new host
export async function POST(request: NextRequest) {
  return NextResponse.json(
    { 
      error: 'Host endpoints are deprecated',
      message: 'Host CRUD operations have been removed. Use User CRUD operations instead.'
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  )
}
