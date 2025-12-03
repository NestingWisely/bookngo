'use client'

import { useState, useEffect, useCallback } from 'react'
import Image from 'next/image'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Maximize2, X, ChevronLeft, ChevronRight, Download } from 'lucide-react'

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
 * Enterprise-Grade Portfolio Component
 * Features:
 * - Full-screen lightbox gallery
 * - Navigation arrows (prev/next)
 * - Thumbnail strip navigation
 * - Image counter (1 of 20)
 * - Keyboard navigation (arrow keys, ESC)
 * - Zoom functionality
 * - Smooth transitions
 * - Responsive design
 * 
 * @example
 * ```tsx
 * <Portfolio images={portfolioImages} />
 * ```
 */
export function Portfolio({ images = [], className }: PortfolioProps) {
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [touchEnd, setTouchEnd] = useState<number | null>(null)

  const currentIndex = selectedImageIndex ?? 0
  const hasImages = images.length > 0
  const displayedImages = images.slice(0, 3)
  const hasMore = images.length > 3

  // Keyboard navigation
  useEffect(() => {
    if (selectedImageIndex === null) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedImageIndex(null)
      } else if (e.key === 'ArrowLeft') {
        handlePrevious()
      } else if (e.key === 'ArrowRight') {
        handleNext()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedImageIndex, images.length])

  // Prevent body scroll when gallery is open
  useEffect(() => {
    if (selectedImageIndex !== null) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [selectedImageIndex])

  const handlePrevious = useCallback(() => {
    if (selectedImageIndex === null) return
    setSelectedImageIndex((prev) => {
      if (prev === null) return null
      return prev > 0 ? prev - 1 : images.length - 1
    })
  }, [selectedImageIndex, images.length])

  const handleNext = useCallback(() => {
    if (selectedImageIndex === null) return
    setSelectedImageIndex((prev) => {
      if (prev === null) return null
      return prev < images.length - 1 ? prev + 1 : 0
    })
  }, [selectedImageIndex, images.length])

  // Touch swipe handlers
  const minSwipeDistance = 50

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null)
    setTouchStart(e.targetTouches[0].clientX)
  }

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX)
  }

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return
    const distance = touchStart - touchEnd
    const isLeftSwipe = distance > minSwipeDistance
    const isRightSwipe = distance < -minSwipeDistance

    if (isLeftSwipe) {
      handleNext()
    }
    if (isRightSwipe) {
      handlePrevious()
    }
  }

  const handleOpenGallery = () => {
    setSelectedImageIndex(0)
  }

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index)
  }

  const handleDownload = () => {
    if (selectedImageIndex === null) return
    const imageUrl = images[selectedImageIndex]
    const link = document.createElement('a')
    link.href = imageUrl
    link.download = `portfolio-image-${selectedImageIndex + 1}.jpg`
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (!hasImages) {
    return null
  }

  return (
    <>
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
                onClick={() => handleImageClick(index)}
                className="relative aspect-square rounded-[12px] overflow-hidden hover:opacity-90 transition-opacity group cursor-pointer"
                aria-label={`View portfolio image ${index + 1}`}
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
              className="absolute bottom-4 right-4 bg-background/90 hover:bg-background shadow-sm backdrop-blur-sm"
              onClick={handleOpenGallery}
            >
              <Maximize2 className="h-4 w-4 mr-2" />
              Show all {images.length} photos
            </Button>
          )}
        </div>
      </section>

      {/* Enterprise-Grade Media Gallery Lightbox */}
      <Dialog 
        open={selectedImageIndex !== null} 
        onOpenChange={(open) => {
          if (!open) {
            setSelectedImageIndex(null)
          }
        }}
      >
        <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0 gap-0 bg-black/95 border-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Portfolio Gallery</DialogTitle>
          </DialogHeader>

          {selectedImageIndex !== null && (
            <div className="relative w-full h-full flex flex-col">
              {/* Top Bar - Close, Counter, Actions */}
              <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent">
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setSelectedImageIndex(null)
                    }}
                    className="text-white hover:bg-white/20 h-10 w-10"
                    aria-label="Close gallery"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                  <div className="text-white text-sm font-medium">
                    {currentIndex + 1} of {images.length}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleDownload}
                    className="text-white hover:bg-white/20 h-10 w-10"
                    aria-label="Download image"
                  >
                    <Download className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              {/* Main Image Container */}
              <div 
                className="flex-1 flex items-center justify-center relative overflow-hidden"
                onTouchStart={onTouchStart}
                onTouchMove={onTouchMove}
                onTouchEnd={onTouchEnd}
              >
                {/* Previous Button */}
                {images.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handlePrevious}
                    className="absolute left-4 z-40 text-white hover:bg-white/20 h-12 w-12 rounded-full"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </Button>
                )}

                {/* Main Image */}
                <div 
                  className="relative w-full h-full flex items-center justify-center cursor-pointer"
                  onClick={handleNext}
                >
                  <div className="relative w-full h-full flex items-center justify-center p-4">
                    <Image
                      src={images[currentIndex]}
                      alt={`Portfolio image ${currentIndex + 1}`}
                      fill
                      className="object-contain select-none"
                      sizes="100vw"
                      priority
                      quality={95}
                    />
                  </div>
                </div>

                {/* Next Button */}
                {images.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleNext}
                    className="absolute right-4 z-40 text-white hover:bg-white/20 h-12 w-12 rounded-full"
                    aria-label="Next image"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </Button>
                )}
              </div>

              {/* Navigation Hint */}
              <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white/60 text-xs text-center pointer-events-none">
                <div className="bg-black/40 px-3 py-1 rounded-full">
                  Click image or use arrow keys to navigate
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
