'use client'

import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import Image from 'next/image'
import { type ServicePackage, type User } from '@/types'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UserInfoCard } from '@/components/UserInfoCard'

export interface PackageModalProps {
  /**
   * All available packages
   */
  packages: ServicePackage[]
  /**
   * Currently selected package
   */
  selectedPackage: ServicePackage | null
  /**
   * Whether the modal is open
   */
  open: boolean
  /**
   * Callback when modal should close
   */
  onOpenChange: (open: boolean) => void
  /**
   * Callback when a package is selected
   */
  onPackageSelect?: (pkg: ServicePackage) => void
  /**
   * Callback when user clicks on a package to view it (without selecting)
   * If not provided, clicking on "Other options" will call onPackageSelect
   */
  onPackageView?: (pkg: ServicePackage) => void
  /**
   * Service provider/user information (replaces host)
   */
  user?: User
  /**
   * Service title
   */
  serviceTitle?: string
}

/**
 * PackageModal - Modal dialog for viewing and selecting service packages
 * Matches Airbnb package modal design exactly
 */
export function PackageModal({
  packages,
  selectedPackage,
  open,
  onOpenChange,
  onPackageSelect,
  onPackageView,
  user,
  serviceTitle,
}: PackageModalProps) {
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const scrollContainerRef = useRef<HTMLDivElement>(null)

  // Scroll to top when package changes
  useLayoutEffect(() => {
    if (scrollContainerRef.current && selectedPackage) {
      // Use requestAnimationFrame to ensure DOM has updated
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0
        }
      })
      setCurrentImageIndex(0)
    }
  }, [selectedPackage?.id])

  // Also scroll to top when modal opens
  useEffect(() => {
    if (open && scrollContainerRef.current && selectedPackage) {
      const timer = setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0
        }
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [open, selectedPackage?.id])

  if (!selectedPackage || packages.length === 0) {
    return null
  }

  // Get image URLs for the selected package
  const getPackageImages = (pkg: ServicePackage): string[] => {
    const imageUrl =
      typeof pkg.image === 'string'
        ? pkg.image
        : pkg.image?.url || pkg.image_url || null
    
    // For now, use the same image multiple times (in real app, you'd have multiple images per package)
    return imageUrl ? [imageUrl, imageUrl, imageUrl] : []
  }

  const packageImages = getPackageImages(selectedPackage)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[calc(100vw-16px)] sm:w-full h-[90vh] max-h-[800px] p-0 gap-0 overflow-hidden sm:max-w-5xl m-2 sm:m-4">
        {/* Accessibility: Dialog Title and Description (visually hidden, used by screen readers) */}
        <DialogTitle className="absolute w-[1px] h-[1px] p-0 -m-[1px] overflow-hidden clip-[0_0_0_0] whitespace-nowrap border-0">
          {selectedPackage.name} - Package Details
        </DialogTitle>
        <DialogDescription className="absolute w-[1px] h-[1px] p-0 -m-[1px] overflow-hidden clip-[0_0_0_0] whitespace-nowrap border-0">
          View details for {selectedPackage.name} package. Price: ${selectedPackage.price} per {selectedPackage.priceUnit}. Duration: {selectedPackage.duration || 'Not specified'}.
        </DialogDescription>

        {/* Close Button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 sm:right-4 sm:top-4 z-50 rounded-full h-8 w-8 bg-background/80 backdrop-blur-sm hover:bg-background"
          onClick={() => onOpenChange(false)}
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </Button>

        <div className="flex flex-col h-full overflow-hidden">
          {/* Main Content: Image Gallery + Package Details - Entire content scrolls */}
          <div 
            ref={scrollContainerRef}
            className="flex flex-col md:flex-row flex-1 overflow-y-auto overflow-x-hidden min-h-0"
          >
            {/* Left: Image Gallery */}
            <div className="w-full md:w-1/2 flex flex-col border-b md:border-b-0 md:border-r border-border flex-shrink-0">
              {/* User Info and Service Title */}
              <UserInfoCard
                user={user}
                title={serviceTitle}
                avatarSize="md"
                showRole={false}
                clickable={true}
                padding="md"
                showBorder={true}
              />

              {/* Main Image */}
              <div className="relative bg-muted w-full aspect-[16/9] flex-shrink-0">
                {packageImages.length > 0 ? (
                  <Image
                    src={packageImages[currentImageIndex] || packageImages[0]}
                    alt={selectedPackage.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-muted">
                    <span className="text-muted-foreground">No image available</span>
                  </div>
                )}
              </div>

              {/* Image Thumbnails */}
              {packageImages.length > 1 && (
                <div className="flex gap-2 p-2 sm:p-4 border-t border-border bg-background overflow-x-auto flex-shrink-0">
                  {packageImages.map((img, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setCurrentImageIndex(index)}
                      className={cn(
                        'relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 transition-all flex-shrink-0',
                        currentImageIndex === index
                          ? 'border-primary'
                          : 'border-transparent hover:border-border'
                      )}
                    >
                      <Image
                        src={img}
                        alt={`${selectedPackage.name} - Image ${index + 1}`}
                        fill
                        className="object-cover"
                        sizes="(max-width: 640px) 64px, 80px"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Package Details */}
            <div className="w-full md:w-1/2 flex flex-col min-h-0">
              <div className="p-4 sm:p-6 md:p-8">
                {/* Package Name */}
                <h2 className="text-2xl sm:text-3xl font-semibold text-foreground mb-3 sm:mb-4">
                  {selectedPackage.name}
                </h2>

                {/* Price and Duration */}
                <div className="flex items-center gap-2 mb-3 sm:mb-4 text-base sm:text-lg flex-wrap">
                  <span className="font-semibold text-foreground">
                    ${selectedPackage.price}
                  </span>
                  <span className="text-muted-foreground">
                    / {selectedPackage.priceUnit}
                  </span>
                  {selectedPackage.duration && (
                    <>
                      <span className="text-muted-foreground">·</span>
                      <span className="text-muted-foreground">
                        {selectedPackage.duration}
                      </span>
                    </>
                  )}
                </div>

                {/* Description */}
                {selectedPackage.description && (
                  <p className="text-sm sm:text-base text-foreground leading-relaxed mb-6 sm:mb-8">
                    {selectedPackage.description}
                  </p>
                )}

                {/* Select Package Button */}
                <div className="mb-6 sm:mb-8">
                  <Button
                    className="w-full h-12 rounded-lg font-semibold text-base"
                    onClick={() => {
                      onPackageSelect?.(selectedPackage)
                      onOpenChange(false)
                    }}
                  >
                    Select this package
                  </Button>
                </div>

                {/* Other Packages List */}
                {packages.length > 1 && (
                  <div className="space-y-4 sm:space-y-6">
                    <h3 className="text-lg sm:text-xl font-semibold text-foreground">
                      Other options
                    </h3>
                    <div className="space-y-3 sm:space-y-4">
                      {packages
                        .filter((pkg) => pkg.id !== selectedPackage.id)
                        .map((pkg) => {
                          const pkgImageUrl =
                            typeof pkg.image === 'string'
                              ? pkg.image
                              : pkg.image?.url || pkg.image_url || null

                          return (
                            <div
                              key={pkg.id}
                              className="flex gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border border-border hover:bg-accent/50 transition-colors cursor-pointer"
                              onClick={() => {
                                if (onPackageView) {
                                  onPackageView(pkg)
                                } else {
                                  onPackageSelect?.(pkg)
                                }
                              }}
                            >
                              {pkgImageUrl && (
                                <div className="relative w-12 h-12 sm:w-16 sm:h-16 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                                  <Image
                                    src={pkgImageUrl}
                                    alt={pkg.name}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 640px) 48px, 64px"
                                  />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <h4 className="text-base sm:text-lg font-semibold text-foreground mb-1">
                                  {pkg.name}
                                </h4>
                                <div className="flex items-center gap-2 text-xs sm:text-sm flex-wrap">
                                  <span className="font-semibold text-foreground">
                                    ${pkg.price}
                                  </span>
                                  <span className="text-muted-foreground">
                                    / {pkg.priceUnit}
                                  </span>
                                  {pkg.duration && (
                                    <>
                                      <span className="text-muted-foreground">·</span>
                                      <span className="text-muted-foreground">
                                        {pkg.duration}
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

