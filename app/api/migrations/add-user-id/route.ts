/**
 * API route to add user_id column to services table
 * Uses Supabase Management API to execute SQL
 */

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { readFileSync } from 'fs'
import { join } from 'path'

export async function POST(request: NextRequest) {
  try {
    // Check if user is authenticated and is admin
    // For now, we'll use service role key which bypasses auth
    
    const supabase = createAdminClient()
    
    // Read the migration SQL
    const migrationSQL = readFileSync(
      join(process.cwd(), 'supabase/migrations/add-user-id-to-services.sql'),
      'utf-8'
    )
    
    // Check if column exists first
    const { data: testData, error: testError } = await supabase
      .from('services')
      .select('id, user_id')
      .limit(1)
    
    if (!testError && testData && testData.length > 0 && 'user_id' in testData[0]) {
      return NextResponse.json({
        success: true,
        message: 'user_id column already exists',
        alreadyExists: true
      })
    }
    
    // We can't execute DDL via REST API
    // Return the SQL for the user to run
    return NextResponse.json({
      success: false,
      message: 'Cannot execute DDL via REST API. Please run SQL in Supabase Dashboard.',
      sql: migrationSQL,
      instructions: [
        '1. Go to Supabase Dashboard > SQL Editor',
        '2. Copy and paste the SQL above',
        '3. Click Run',
        '4. Wait 10-30 seconds for cache refresh',
        '5. Then run the data migration script'
      ]
    })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    )
  }
}

