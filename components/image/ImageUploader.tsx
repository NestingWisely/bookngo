'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ImageCropDialog } from './ImageCropDialog'
import { toast } from 'sonner'

export interface ImageUploaderProps {
  currentImageUrl?: string
  onImageChange: (imageId: string, imageUrl: string) => Promise<void>
  aspectRatio?: number // width / height, e.g., 16/9 = 1.777, 1/1 = 1
  folder?: string
  title?: string
  description?: string
  className?: string
  variant?: 'avatar' | 'cover' | 'default'
  maxSizeMB?: number
}

export function ImageUploader({
  currentImageUrl,
  onImageChange,
  aspectRatio,
  folder = 'bookngo',
  title,
  description,
  className,
  variant = 'default',
  maxSizeMB = 5,
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = React.useState(false)
  const [isCropDialogOpen, setIsCropDialogOpen] = React.useState(false)
  const [previewImage, setPreviewImage] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file')
      return
    }

    // Validate file size
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error(`Image size must be less than ${maxSizeMB}MB`)
      return
    }

    // Create preview
    const reader = new FileReader()
    reader.onload = (event) => {
      const result = event.target?.result as string
      setPreviewImage(result)
      setIsCropDialogOpen(true)
    }
    reader.readAsDataURL(file)
  }

  const handleCrop = async (croppedBlob: Blob) => {
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', croppedBlob, 'cropped-image.jpg')
      formData.append('folder', folder)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload image')
      }

      if (!data.image_id) {
        throw new Error('No image ID returned from upload')
      }

      await onImageChange(data.image_id, data.url)
      toast.success('Image updated successfully')
      setPreviewImage(null)
    } catch (error: any) {
      console.error('Error uploading image:', error)
      toast.error(error.message || 'Failed to upload image')
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemove = async () => {
    try {
      await onImageChange('', '')
      toast.success('Image removed successfully')
    } catch (error: any) {
      console.error('Error removing image:', error)
      toast.error('Failed to remove image')
    }
  }

  const getAspectRatioClass = () => {
    if (variant === 'cover') return 'aspect-[473/159]'
    return aspectRatio ? `aspect-[${aspectRatio}]` : 'aspect-auto'
  }

  // Avatar variant: show as a small button overlay
  if (variant === 'avatar') {
    return (
      <>
        <div className="relative">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className={cn('rounded-full', className)}
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            title={currentImageUrl ? 'Change avatar' : 'Upload avatar'}
          >
            {isUploading ? (
              <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : currentImageUrl ? (
              <Upload className="h-4 w-4" />
            ) : (
              <ImageIcon className="h-4 w-4" />
            )}
          </Button>
          {currentImageUrl && (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute -top-1 -right-1 h-5 w-5 rounded-full"
              onClick={handleRemove}
              disabled={isUploading}
              title="Remove avatar"
            >
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
          disabled={isUploading}
        />
        {/* Crop Dialog */}
        {previewImage && (
          <ImageCropDialog
            open={isCropDialogOpen}
            onOpenChange={setIsCropDialogOpen}
            imageSrc={previewImage}
            aspectRatio={1}
            onCrop={handleCrop}
            title={title || 'Crop Avatar'}
            description={description || 'Select the area to use for your avatar. The image will be cropped to a square (1:1 aspect ratio).'}
          />
        )}
      </>
    )
  }

  return (
    <>
      <div className={cn('space-y-4', className)}>
        {/* Current Image Preview */}
        {currentImageUrl && (
          <div className="relative group">
            <div className={cn('relative overflow-hidden rounded-lg border border-border bg-muted', getAspectRatioClass())}>
              <img
                src={currentImageUrl}
                alt="Current image"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Change
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleRemove}
                    disabled={isUploading}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Button (when no image) */}
        {!currentImageUrl && (
          <div
            className={cn(
              'relative border-2 border-dashed border-border rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer',
              getAspectRatioClass(),
              'flex items-center justify-center'
            )}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="text-center space-y-2 p-6">
              <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground" />
              <div className="space-y-1">
                <p className="text-sm font-medium">Click to upload</p>
                <p className="text-xs text-muted-foreground">
                  {variant === 'cover' && '473:159 aspect ratio recommended'}
                  {!variant && 'Image file'}
                </p>
                <p className="text-xs text-muted-foreground">Max {maxSizeMB}MB</p>
              </div>
            </div>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileSelect}
          disabled={isUploading}
        />
      </div>

      {/* Crop Dialog */}
      {previewImage && (
        <ImageCropDialog
          open={isCropDialogOpen}
          onOpenChange={setIsCropDialogOpen}
          imageSrc={previewImage}
          aspectRatio={variant === 'avatar' ? 1 : variant === 'cover' ? 473 / 159 : aspectRatio}
          onCrop={handleCrop}
          title={title || (variant === 'avatar' ? 'Crop Avatar' : variant === 'cover' ? 'Crop Cover Image' : 'Crop Image')}
          description={description || 'Adjust the image to select the area you want to use'}
        />
      )}
    </>
  )
}

