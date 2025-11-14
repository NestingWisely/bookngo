import { v2 as cloudinary } from 'cloudinary'
import { join } from 'path'
import * as dotenv from 'dotenv'

// Load environment variables if running in Node.js (for seed scripts)
if (typeof window === 'undefined') {
  dotenv.config({ path: join(process.cwd(), '.env.local') })
}

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export default cloudinary

export const uploadImage = async (file: File, folder: string = 'bookngo') => {
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'auto',
        upload_preset: 'bookngo_upload',
      },
      (error, result) => {
        if (error) reject(error)
        else resolve(result)
      }
    ).end(buffer)
  })
}

/**
 * Upload an image from a URL to Cloudinary
 * Uses the bookngo_upload preset which applies transformations (f_webp, q_95)
 * 
 * @param imageUrl - The URL of the image to upload
 * @param folder - The folder to store the image in (default: 'bookngo')
 * @param uploadPreset - The upload preset to use (default: 'bookngo_upload')
 * @returns Promise resolving to the Cloudinary upload result with secure URL
 */
export const uploadImageFromUrl = async (
  imageUrl: string,
  folder: string = 'bookngo',
  uploadPreset: string = 'bookngo_upload'
): Promise<{ url: string; public_id: string; secure_url: string; width?: number; height?: number }> => {
  try {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder,
      upload_preset: uploadPreset,
      resource_type: 'auto',
      overwrite: false, // Don't overwrite existing images
      use_filename: true, // Use the original filename
      unique_filename: true, // Ensure unique filenames
      // Transformation is handled by the upload preset (f_webp, q_95)
      // If preset doesn't have transformations, they can be applied here:
      // transformation: [{ fetch_format: 'webp', quality: '95' }]
    })

    return {
      url: result.secure_url,
      public_id: result.public_id,
      secure_url: result.secure_url,
      width: result.width,
      height: result.height,
    }
  } catch (error: any) {
    console.error('Error uploading image to Cloudinary:', error?.message || error)
    throw error
  }
}

export const getImageUrl = (publicId: string, transformations?: Record<string, any>) => {
  return cloudinary.url(publicId, {
    secure: true,
    ...transformations,
  })
}

