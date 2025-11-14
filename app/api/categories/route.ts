/**
 * API routes for Category CRUD operations
 * POST /api/categories - Create a new category
 * GET /api/categories - Get all categories
 */

import { NextRequest, NextResponse } from 'next/server'
import { createCategory } from '@/lib/supabase/crud'
import { getCategories } from '@/lib/supabase/queries'
import { categorySchema } from '@/lib/validations/schemas'
import { type Category } from '@/types'

// GET /api/categories - Get all categories
export async function GET(request: NextRequest) {
  try {
    const categories = await getCategories()

    return NextResponse.json(categories)
  } catch (error: any) {
    console.error('Error in GET /api/categories:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/categories - Create a new category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate request body
    const validationResult = categorySchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation error', details: validationResult.error.errors },
        { status: 400 }
      )
    }

    // Filter out null values to match the expected type
    const categoryData = Object.fromEntries(
      Object.entries(validationResult.data).filter(([_, value]) => value !== null)
    ) as Omit<Category, 'id' | 'created_at' | 'updated_at'>

    const category = await createCategory(categoryData)

    if (!category) {
      return NextResponse.json(
        { error: 'Failed to create category' },
        { status: 500 }
      )
    }

    return NextResponse.json(category, { status: 201 })
  } catch (error: any) {
    console.error('Error in POST /api/categories:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
