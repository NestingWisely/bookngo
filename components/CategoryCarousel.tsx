'use client'

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { CategoryCard } from '@/components/CategoryCard'
import { type CategoryCarouselProps, type Category } from '@/types'
import { cn } from '@/lib/utils'

export function CategoryCarousel({
  title,
  categories,
  location,
  renderCategory,
  onCategoryClick,
  cardConfig,
  carouselConfig,
  showHeader = true,
  showCount = true,
  className,
  headerClassName,
}: CategoryCarouselProps) {
  const defaultCarouselOptions = {
    align: 'start' as const,
    loop: false,
    dragFree: true,
    containScroll: 'trimSnaps' as const,
    ...carouselConfig,
  }

  const handleCategoryClick = (category: Category) => {
    if (onCategoryClick) {
      onCategoryClick(category)
    }
  }

  return (
    <section className={cn('py-8 lg:py-12 bg-background', className)}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        {showHeader && (
          <div className={cn('flex items-center justify-between mb-6', headerClassName)}>
            <h2 className="text-lg font-semibold text-foreground">
              {location ? `${title} in ${location}` : title}
            </h2>
            {showCount && (
              <div className="text-sm text-muted-foreground hidden sm:block">
                {categories.length} categories
              </div>
            )}
          </div>
        )}

        {/* Category Carousel */}
        <Carousel opts={defaultCarouselOptions} className="w-full relative">
          <CarouselContent className="-ml-2 md:-ml-4 scrollbar-hide">
            {categories.map((category) => (
              <CarouselItem key={category.id} className="pl-2 md:pl-4 basis-auto">
                {renderCategory ? (
                  renderCategory(category)
                ) : (
                  <CategoryCard
                    category={category}
                    cardConfig={cardConfig}
                    onCategoryClick={handleCategoryClick}
                    href={`/services?category=${category.slug}`}
                  />
                )}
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
