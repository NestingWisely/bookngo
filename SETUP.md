# bookNgo Setup Guide

## Overview

This project has been set up with Next.js 16, React 19, Shadcn UI, Supabase, and Cloudinary, matching the exact layout of the Airbnb services page.

## Project Structure

```
bookngo/
├── app/                      # Next.js App Router
│   ├── layout.tsx           # Root layout with metadata
│   ├── page.tsx             # Homepage with all components
│   └── globals.css          # Global styles with Airbnb brand colors
├── components/              # React components
│   ├── ui/                 # Shadcn UI components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── carousel.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── input.tsx
│   │   └── badge.tsx
│   ├── Header.tsx          # Header component (80px height)
│   ├── CategoryCarousel.tsx # Category carousel (165.77px × 207.5px cards)
│   ├── ServiceCarousel.tsx  # Service carousel (182.55px × 215.41px cards)
│   └── Footer.tsx          # Footer component
├── lib/                    # Utility libraries
│   ├── supabase/
│   │   ├── client.ts       # Browser Supabase client
│   │   └── server.ts       # Server Supabase client
│   ├── cloudinary.ts       # Cloudinary configuration
│   └── utils.ts            # Utility functions
├── types/                  # TypeScript types
│   └── index.ts
├── supabase/              # Database schema
│   └── schema.sql         # SQL schema with tables and policies
├── package.json           # Dependencies
├── next.config.js         # Next.js configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── tsconfig.json          # TypeScript configuration
├── components.json        # Shadcn UI configuration
└── README.md              # Project documentation
```

## Next Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://kchaizbrxmgfxgohegvp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtjaGFpemJyeG1nZnhnb2hlZ3ZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4NjM5NzAsImV4cCI6MjA3ODQzOTk3MH0.QMPwFhjdMceZfMTjr_DnZzdAj4umMAYW9KbFgecxpZo
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtjaGFpemJyeG1nZnhnb2hlZ3ZwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2Mjg2Mzk3MCwiZXhwIjoyMDc4NDM5OTcwfQ.8ZkgKj6bgmtFpjWDH2j9g5Iv_EysJuIsE7oVo0DN1O4

# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dcr8qzmxw
CLOUDINARY_API_KEY=479754763246181
CLOUDINARY_API_SECRET=_m5ymj0-AdFj2i4B46lO3W2ULoU
CLOUDINARY_URL=cloudinary://479754763246181:_m5ymj0-AdFj2i4B46lO3W2ULoU@dcr8qzmxw

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Set Up Supabase Database

1. Go to your Supabase dashboard
2. Navigate to the SQL Editor
3. Run the SQL schema from `supabase/schema.sql`
4. This will create:
   - `categories` table
   - `services` table
   - Indexes for performance
   - Row Level Security (RLS) policies
   - Sample category data

### 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Key Features

### Header Component
- Sticky header (80px height)
- Integrated search bar with tabs (Homes, Experiences, Services)
- User menu dropdown
- Responsive design for mobile and desktop

### Category Carousel
- Horizontal scrolling carousel
- Category cards: 165.77px × 207.5px
- 4px border radius
- Navigation arrows
- Shows category name, image, and availability count

### Service Carousel
- Horizontal scrolling carousel
- Service cards: 182.55px × 215.41px
- 20px border radius
- Price display and ratings
- Wishlist functionality
- Image hover effects

### Footer Component
- Multi-column layout (Support, Hosting, Company, Legal)
- Links for each section
- bookNgo branding

## Styling

The application uses Tailwind CSS with custom colors matching the Airbnb brand:

- **Brand Color**: #FF385C (Airbnb red)
- **Text Color**: rgb(34, 34, 34)
- **Font**: Circular, -apple-system, BlinkMacSystemFont, Roboto
- **Base Font Size**: 14px
- **Line Height**: 20.02px

## Database Schema

### Categories Table
- `id` (uuid, primary key)
- `name` (text)
- `slug` (text, unique)
- `image` (text)
- `count` (integer, nullable)
- `status` (text: 'available' | 'coming-soon')
- `description` (text, nullable)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### Services Table
- `id` (uuid, primary key)
- `title` (text)
- `description` (text, nullable)
- `image` (text)
- `price` (numeric)
- `price_unit` (text)
- `rating` (numeric, nullable)
- `review_count` (integer, nullable)
- `location` (text, nullable)
- `category_id` (uuid, foreign key)
- `created_at` (timestamp)
- `updated_at` (timestamp)

## Next Steps for Development

1. **Connect to Supabase**: Update `app/page.tsx` to fetch data from Supabase instead of using mock data
2. **Add Authentication**: Implement user authentication using Supabase Auth
3. **Add Service Details Page**: Create a service details page with booking functionality
4. **Add Search Functionality**: Implement search functionality for services
5. **Add Filtering**: Add filters for categories, price range, ratings, etc.
6. **Add Image Upload**: Implement image upload functionality using Cloudinary
7. **Add Booking System**: Create a booking system for services
8. **Add Reviews**: Implement review system for services
9. **Add User Dashboard**: Create a user dashboard for managing bookings
10. **Add Admin Panel**: Create an admin panel for managing services and categories

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables
4. Deploy

### Environment Variables for Production

Make sure to add all environment variables in your deployment platform:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `CLOUDINARY_URL`
- `NEXT_PUBLIC_APP_URL`

## Troubleshooting

### Common Issues

1. **Module not found**: Run `npm install` to install all dependencies
2. **Environment variables not working**: Make sure `.env.local` is in the root directory
3. **Database connection issues**: Check your Supabase credentials and ensure the database is set up
4. **Image loading issues**: Check your Cloudinary credentials and image URLs
5. **Type errors**: Run `npm run lint` to check for type errors

## Support

For support, refer to the README.md file or open an issue in the repository.

