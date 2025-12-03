/**
 * API routes for customers
 * GET /api/customers - List all customers
 * POST /api/customers - Create a new customer
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { customerSchema } from '@/lib/validations/schemas'
import { createCustomer } from '@/lib/supabase/crud'
import { getCustomers } from '@/lib/supabase/user-helpers'

/**
 * GET /api/customers
 * List all customers
 */
export async function GET(request: NextRequest) {
  try {
    const customers = await getCustomers()
    return NextResponse.json(customers, { status: 200 })
  } catch (error: any) {
    console.error('Error fetching customers:', error)
    return NextResponse.json(
      { error: 'Failed to fetch customers' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/customers
 * Create a new customer
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate input
    const validationResult = customerSchema.safeParse(body)
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.issues },
        { status: 400 }
      )
    }

    // Create customer
    const customer = await createCustomer(validationResult.data)
    
    if (!customer) {
      return NextResponse.json(
        { error: 'Failed to create customer' },
        { status: 500 }
      )
    }

    return NextResponse.json(customer, { status: 201 })
  } catch (error: any) {
    console.error('Error creating customer:', error)
    return NextResponse.json(
      { error: 'Failed to create customer' },
      { status: 500 }
    )
  }
}

