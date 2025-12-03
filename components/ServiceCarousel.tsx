'use client'

import Link from 'next/link'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { ServiceCard } from '@/components/ServiceCard'
import { type ServiceCarouselProps, type Service } from '@/types'
import { cn } from '@/lib/utils'

export function ServiceCarousel({
  title,
  services,
  viewAllHref,
  renderService,
  onServiceClick,
  onWishlistClick,
  cardConfig,
  carouselConfig,
  showWishlist = true,
  showRating = true,
  showHeader = true,
  className,
  headerClassName,
}: ServiceCarouselProps) {
  const defaultCarouselOptions = {
    align: 'start' as const,
    loop: false,
    dragFree: true,
    containScroll: 'trimSnaps' as const,
    ...carouselConfig,
  }

  const handleServiceClick = (service: Service) => {
    if (onServiceClick) {
      onServiceClick(service)
    }
  }

  const handleWishlistClick = (service: Service) => {
    if (onWishlistClick) {
      onWishlistClick(service)
    }
  }

  return (
    <section className={cn('py-8 lg:py-12 bg-background', className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        {showHeader && (
          <div className={cn('flex items-center justify-between mb-6', headerClassName)}>
            <Link
              href={viewAllHref || `/services?category=${title.toLowerCase()}`}
              className="group"
            >
              <h2 className="text-lg font-semibold text-foreground group-hover:underline inline-flex items-center gap-2">
                {title}
              </h2>
            </Link>
            {viewAllHref && (
              <Link
                href={viewAllHref}
                className="text-sm font-semibold text-foreground hover:underline hidden sm:block"
              >
                Show all
              </Link>
            )}
          </div>
        )}

        {/* Service Carousel */}
        <Carousel opts={defaultCarouselOptions} className="w-full relative">
          <CarouselContent className="-ml-2 md:-ml-4 scrollbar-hide">
            {services.map((service) => (
              <CarouselItem key={service.id} className="pl-2 md:pl-4 basis-[280px] sm:basis-[300px]">
                <div className="w-full">
                  {renderService ? (
                    renderService(service)
                  ) : (
                    <ServiceCard
                      service={service}
                      cardConfig={cardConfig}
                      onServiceClick={handleServiceClick}
                      onWishlistClick={handleWishlistClick}
                      showWishlist={showWishlist}
                      showRating={showRating}
                      href={`/services/${service.id}`}
                      className="w-full"
                    />
                  )}
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious className="left-0 lg:-left-12 bg-background border border-border hover:bg-accent shadow-lg h-8 w-8" />
          <CarouselNext className="right-0 lg:-right-12 bg-background border border-border hover:bg-accent shadow-lg h-8 w-8" />
        </Carousel>
      </div>
    </section>
  )
}
