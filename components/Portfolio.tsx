'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Maximize2 } from 'lucide-react'

export interface PortfolioProps {
  /**
   * Array of image URLs to display
   */
  images?: string[]
  /**
   * Additional CSS classes
   */
  className?: string
}

/**
 * Portfolio - Reusable portfolio component
 * Matches Airbnb service detail page design exactly
 * 
 * @example
 * ```tsx
 * <Portfolio images={portfolioImages} />
 * ```
 */
export function Portfolio({ images = [], className }: PortfolioProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)

  if (images.length === 0) {
    return null
  }

  const displayedImages = images.slice(0, 3)
  const hasMore = images.length > 3

  return (
    <section className={cn('space-y-4', className)}>
      <h2 className="text-[22px] font-semibold leading-[26px] text-foreground">
        My portfolio
      </h2>

      <div className="relative">
        <div className="grid grid-cols-3 gap-2">
          {displayedImages.map((image, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSelectedImage(image)}
              className="relative aspect-square rounded-[12px] overflow-hidden hover:opacity-90 transition-opacity group"
            >
              <Image
                src={image}
                alt={`Portfolio image ${index + 1}`}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 33vw, 200px"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
            </button>
          ))}
        </div>

        {/* Open Gallery Button */}
        {hasMore && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute bottom-4 right-4 bg-background/90 hover:bg-background shadow-sm"
            onClick={() => setSelectedImage(images[0])}
          >
            <Maximize2 className="h-4 w-4 mr-2" />
            Open media gallery
          </Button>
        )}
      </div>

      {/* Image Dialog */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Portfolio Gallery</DialogTitle>
          </DialogHeader>
          {selectedImage && (
            <div className="relative w-full aspect-video">
              <Image
                src={selectedImage}
                alt="Portfolio image"
                fill
                className="object-contain"
                sizes="100vw"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

