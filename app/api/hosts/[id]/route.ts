/**
 * API routes for Host operations by ID
 * DEPRECATED: Host CRUD operations have been removed. Use User CRUD operations instead.
 * This endpoint is kept for backward compatibility but returns an error.
 */

import { NextRequest, NextResponse } from 'next/server'

// GET /api/hosts/[id] - Get a host by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return NextResponse.json(
    { 
      error: 'Host endpoints are deprecated',
      message: 'Host CRUD operations have been removed. Use User CRUD operations instead.'
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  )
}

// PUT /api/hosts/[id] - Update a host
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return NextResponse.json(
    { 
      error: 'Host endpoints are deprecated',
      message: 'Host CRUD operations have been removed. Use User CRUD operations instead.'
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  )
}

// DELETE /api/hosts/[id] - Delete a host
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return NextResponse.json(
    { 
      error: 'Host endpoints are deprecated',
      message: 'Host CRUD operations have been removed. Use User CRUD operations instead.'
    },
    { status: 410 } // 410 Gone - indicates the resource is no longer available
  )
}

