import Image from 'next/image'
import { UserInfoCard } from '@/components/UserInfoCard'
import { type Service, type User } from '@/types'
import { cn } from '@/lib/utils'

export interface ServiceCoverHeaderProps {
  /**
   * Service information including image and title
   */
  service: Service
  /**
   * User/service provider information (replaces host)
   */
  user?: User
  /**
   * Custom className for the container
   */
  className?: string
  /**
   * Custom className for the cover image container
   */
  imageClassName?: string
  /**
   * Custom className for the title
   */
  titleClassName?: string
  /**
   * Whether to show the user info card
   * @default true
   */
  showUserInfo?: boolean
  /**
   * Avatar size for the user info card
   * @default "md"
   */
  avatarSize?: 'sm' | 'md' | 'lg'
  /**
   * Whether to make the user info clickable
   * @default true
   */
  clickable?: boolean
}

/**
 * ServiceCoverHeader - Reusable component for displaying service cover image, user info, and title
 * Made using Shadcn UI components
 * 
 * Displays:
 * - Service cover image (16:9 aspect ratio)
 * - User info card with avatar and name
 * - Service title
 * 
 * @example
 * ```tsx
 * <ServiceCoverHeader
 *   service={service}
 *   user={service.user}
 *   showUserInfo={true}
 *   avatarSize="md"
 * />
 * ```
 */
export function ServiceCoverHeader({
  service,
  user,
  className,
  imageClassName,
  titleClassName,
  showUserInfo = true,
  avatarSize = 'md',
  clickable = true,
}: ServiceCoverHeaderProps) {
  const displayUser = user || service.user

  return (
    <div className={cn('space-y-4', className)}>
      {/* Cover Image */}
      {(service.image?.url || service.image_url) && (
        <div className={cn('mb-0 w-full overflow-hidden rounded-lg flex-shrink-0', imageClassName)}>
          <button
            type="button"
            className="w-full aspect-[16/9] relative overflow-hidden rounded-lg hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="View service cover image"
          >
            <Image
              src={service.image?.url || service.image_url || ''}
              alt={service.image?.alt_text || service.title || 'Service cover image'}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 344px"
              priority
            />
          </button>
        </div>
      )}

      {/* User Info Card */}
      {showUserInfo && displayUser && (
        <UserInfoCard
          user={displayUser}
          category={service.category?.name}
          avatarSize={avatarSize}
          showRole={false}
          clickable={clickable}
          padding="none"
          showBorder={false}
        />
      )}

      {/* Service Title */}
      {service.title && (
        <h1 className={cn('text-[26px] font-semibold leading-[32px] text-foreground', titleClassName)}>
          {service.title}
        </h1>
      )}
    </div>
  )
}

