/**
 * API route for image uploads
 * POST /api/upload - Upload an image file to Cloudinary
 */

import { NextRequest, NextResponse } from 'next/server'
import { uploadImage } from '@/lib/cloudinary'
import { createClient } from '@/lib/supabase/server'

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

    const formData = await request.formData()
    const file = formData.get('file') as File
    const folder = (formData.get('folder') as string) || 'bookngo'

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Upload to Cloudinary
    const result = await uploadImage(file, folder) as any

    if (!result || !result.secure_url) {
      return NextResponse.json(
        { error: 'Failed to upload image' },
        { status: 500 }
      )
    }

    // Store in images table
    const { data: imageData, error: imageError } = await supabase
      .from('images')
      .insert({
        url: result.secure_url,
        alt_text: file.name || 'Uploaded image',
        width: result.width || null,
        height: result.height || null,
      })
      .select('id, url')
      .single()

    if (imageError && imageError.code !== '23505') {
      console.error('Error storing image:', imageError)
      // Still return the URL even if DB insert fails
    }

    return NextResponse.json({
      url: result.secure_url,
      public_id: result.public_id,
      image_id: imageData?.id || null,
    })
  } catch (error: any) {
    console.error('Error uploading image:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload image' },
      { status: 500 }
    )
  }
}

