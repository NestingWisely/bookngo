/**
 * Script to seed the database with sample service data
 * This creates sample hosts, services, packages, qualifications, and reviews
 * 
 * Usage: npx tsx scripts/seed-services.ts
 */

import { join } from 'path'
import * as dotenv from 'dotenv'
import { createAdminClient } from '../lib/supabase/admin'

// Load environment variables from .env.local
dotenv.config({ path: join(process.cwd(), '.env.local') })

interface SeedData {
  hosts: any[]
  services: any[]
  packages: any[]
  qualifications: any[]
  reviews: any[]
}

async function seedServices() {
  try {
    const supabase = createAdminClient()

    console.log('Seeding database with sample service data...\n')

    // First, get or create a category (Photography)
    console.log('Getting Photography category...\n')
    const { data: categories, error: categoryError } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', 'photography')
      .limit(1)

    if (categoryError || !categories || categories.length === 0) {
      console.error('Error: Photography category not found. Please run the base schema migration first.')
      process.exit(1)
    }

    const categoryId = categories[0].id
    console.log(`✅ Found category: ${categoryId}\n`)

    // Create sample host
    console.log('Creating sample host...\n')
    const { data: hostData, error: hostError } = await supabase
      .from('hosts')
      .insert({
        name: 'Chris',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop',
        role: 'Photographer',
        profile_link: '/users/profile/chris',
      })
      .select()
      .single()

    if (hostError && !hostError.message.includes('duplicate')) {
      console.error('Error creating host:', hostError)
      process.exit(1)
    }

    let hostId: string
    if (hostData) {
      hostId = hostData.id
      console.log(`✅ Created/found host: ${hostId}\n`)
    } else {
      // Host might already exist, try to find it
      const { data: existingHost } = await supabase
        .from('hosts')
        .select('id')
        .eq('name', 'Chris')
        .single()

      if (!existingHost) {
        console.error('Error: Could not create or find host')
        process.exit(1)
      }
      hostId = existingHost.id
      console.log(`✅ Found existing host: ${hostId}\n`)
    }

    // Create sample service
    console.log('Creating sample service...\n')
    const serviceData = {
      title: 'Photography by Chris',
      description: 'Professional photography services',
      full_description:
        'I create stories with light and shadow, focusing on Baltimore and surrounding areas. Send me a message to confirm availability!',
      short_description:
        'I create stories with light and shadow, focusing on Baltimore and surrounding areas.',
      image:
        'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=800&h=600&fit=crop',
      price: 175,
      price_unit: 'group',
      rating: 5.0,
      review_count: 2,
      location: 'Annapolis, MD',
      category_id: categoryId,
      host_id: hostId,
      service_type: 'Photographer in Annapolis',
      service_location: 'Provided at your home',
      availability: 'available',
      cancellation_policy_type: 'free',
      cancellation_policy_description: 'Free cancellation · Up to 1 day before start time',
      cancellation_policy_days_before: 1,
      guest_requirements_min_age: 2,
      guest_requirements_max_guests: 10,
      guest_requirements_description: 'Guests ages 2 and up can attend, up to 10 guests total.',
      accessibility_description: 'Message your host for details.',
      accessibility_learn_more_link: '/help/article/2166',
      location_service_areas: JSON.stringify(['Annapolis', 'Baltimore', 'Fallston', 'Bel Air']),
      location_can_come_to_you: true,
      location_can_come_to_me: true,
      location_address: 'Baltimore, Maryland, 21201',
      location_city: 'Baltimore',
      location_state: 'Maryland',
      location_zip_code: '21201',
      portfolio_images: JSON.stringify([
        'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&h=600&fit=crop',
        'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&h=600&fit=crop',
      ]),
    }

    const { data: service, error: serviceError } = await supabase
      .from('services')
      .insert(serviceData)
      .select()
      .single()

    if (serviceError && !serviceError.message.includes('duplicate')) {
      console.error('Error creating service:', serviceError)
      process.exit(1)
    }

    let serviceId: string
    if (service) {
      serviceId = service.id
      console.log(`✅ Created service: ${serviceId}\n`)
    } else {
      // Service might already exist, try to find it
      const { data: existingService } = await supabase
        .from('services')
        .select('id')
        .eq('title', 'Photography by Chris')
        .single()

      if (!existingService) {
        console.error('Error: Could not create or find service')
        process.exit(1)
      }
      serviceId = existingService.id
      console.log(`✅ Found existing service: ${serviceId}\n`)
    }

    // Create sample packages
    console.log('Creating sample packages...\n')
    const packages = [
      {
        service_id: serviceId,
        name: 'Mini session',
        price: 175,
        price_unit: 'group',
        duration: '30 mins',
        description: 'This quick session comes with 20-plus edited photos.',
        image:
          'https://images.unsplash.com/photo-1469371670807-013ccf25f16a?w=400&h=300&fit=crop',
      },
      {
        service_id: serviceId,
        name: 'Fast photo session',
        price: 200,
        price_unit: 'group',
        duration: '30 mins',
        description: 'Capture any experience with this quick session.',
        image:
          'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=400&h=300&fit=crop',
      },
      {
        service_id: serviceId,
        name: 'Standard session',
        price: 250,
        price_unit: 'group',
        duration: '1 hr',
        description:
          'This is a regular photo session that comes with 50-plus edited photos.',
        image:
          'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=400&h=300&fit=crop',
      },
      {
        service_id: serviceId,
        name: 'Special occasion session',
        price: 500,
        price_unit: 'group',
        duration: '4 hrs',
        description:
          'Celebrate a special occasion with this session, taking as much time as needed at a location of your choosing.',
        image:
          'https://images.unsplash.com/photo-1519741497674-611481863552?w=400&h=300&fit=crop',
      },
    ]

    for (const pkg of packages) {
      const { error: packageError } = await supabase
        .from('service_packages')
        .insert(pkg)
        .select()

      if (packageError && !packageError.message.includes('duplicate')) {
        console.error(`Error creating package ${pkg.name}:`, packageError)
      } else {
        console.log(`✅ Created package: ${pkg.name}`)
      }
    }

    console.log('\n✅ Packages created!\n')

    // Create sample qualifications
    console.log('Creating sample qualifications...\n')
    const qualifications = [
      {
        host_id: hostId,
        title: '20 years of experience',
        description:
          'I have honed my photography skills to help create stories with light and shadow.',
        icon: 'briefcase',
        type: 'experience',
      },
      {
        host_id: hostId,
        title: 'Career highlight',
        description:
          'I have photographed in over 40 countries all around the world.',
        icon: 'award',
        type: 'highlight',
      },
      {
        host_id: hostId,
        title: 'Education and training',
        description:
          'I have studied photography for over 20 years, learning all the time.',
        icon: 'book',
        type: 'education',
      },
    ]

    for (const qual of qualifications) {
      const { error: qualError } = await supabase
        .from('qualifications')
        .insert(qual)
        .select()

      if (qualError && !qualError.message.includes('duplicate')) {
        console.error(`Error creating qualification ${qual.title}:`, qualError)
      } else {
        console.log(`✅ Created qualification: ${qual.title}`)
      }
    }

    console.log('\n✅ Qualifications created!\n')

    // Create sample reviews
    console.log('Creating sample reviews...\n')
    const reviews = [
      {
        service_id: serviceId,
        author: 'Neryda',
        author_avatar:
          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
        author_location: 'South Ogden, UT',
        rating: 5,
        date: 'September 2025',
        text: 'Our pictures turned out so beautiful! Chris is easy to work with and kind. I would hire him again in a heartbeat!',
      },
      {
        service_id: serviceId,
        author: 'Shaana',
        author_avatar:
          'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop',
        author_location: 'Milford Mill, MD',
        rating: 5,
        date: 'May 2025',
        text: "Chris is absolutely amazing! He captured stunning photos of my daughter before she headed to prom, and I couldn't be more grateful. He was kind enough to accommodate a slight delay, which I truly appreciated. Professional, patient, and incredibly talented—Chris was an absolute pleasure to work with. Highly recommend!",
      },
    ]

    for (const review of reviews) {
      const { error: reviewError } = await supabase
        .from('reviews')
        .insert(review)
        .select()

      if (reviewError && !reviewError.message.includes('duplicate')) {
        console.error(`Error creating review by ${review.author}:`, reviewError)
      } else {
        console.log(`✅ Created review by: ${review.author}`)
      }
    }

    console.log('\n✅ Reviews created!\n')

    console.log('✅ Database seeding completed successfully!\n')
    console.log(`✅ Service ID: ${serviceId}`)
    console.log(`✅ Host ID: ${hostId}`)
    console.log(`✅ Category ID: ${categoryId}\n`)
    console.log(`💡 You can now visit: http://localhost:3021/services/${serviceId}`)

    // Get all services to show what was created
    const { data: allServices, error: servicesError } = await supabase
      .from('services')
      .select('id, title, location')
      .order('created_at', { ascending: false })

    if (!servicesError && allServices) {
      console.log(`\n✅ Total services in database: ${allServices.length}`)
      console.log('\nServices:')
      allServices.forEach((s) => {
        console.log(`  - ${s.title} (${s.location}) - ID: ${s.id}`)
        console.log(`    URL: http://localhost:3021/services/${s.id}`)
      })
    }
  } catch (error: any) {
    console.error('\n❌ Error seeding database:', error.message)
    if (error.code) {
      console.error(`Error code: ${error.code}`)
    }
    if (error.detail) {
      console.error(`Detail: ${error.detail}`)
    }
    console.error('\nStack trace:', error.stack)
    process.exit(1)
  }
}

// Run the seed script
seedServices()

