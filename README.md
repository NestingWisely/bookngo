# bookNgo - Service Booking Platform

A Next.js 16 application with React 19, Shadcn UI, Supabase, and Cloudinary, designed to match the Airbnb services page layout exactly.

## Features

- **Next.js 16** with App Router
- **React 19** for modern UI components
- **Shadcn UI** for beautiful, accessible components
- **Supabase** for database and authentication
- **Cloudinary** for image management
- **Exact Airbnb services page layout** with precise measurements

## Tech Stack

- **Framework**: Next.js 16
- **UI Library**: React 19
- **Styling**: Tailwind CSS
- **Components**: Shadcn UI
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Image Management**: Cloudinary
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account
- Cloudinary account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/bookngosocial/bookingo.git
cd bookngo
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file in the root directory:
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

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
bookngo/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Homepage
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── ui/               # Shadcn UI components
│   ├── Header.tsx        # Header component
│   ├── CategoryCarousel.tsx  # Category carousel
│   ├── ServiceCarousel.tsx   # Service carousel
│   └── Footer.tsx        # Footer component
├── lib/                  # Utility libraries
│   ├── supabase/        # Supabase clients
│   ├── cloudinary.ts    # Cloudinary config
│   └── utils.ts         # Utility functions
├── types/               # TypeScript types
└── public/             # Static assets
```

## Key Components

### Header
- Sticky header (80px height)
- Integrated search bar with tabs (Homes, Experiences, Services)
- User menu dropdown
- Responsive design

### Category Carousel
- Horizontal scrolling carousel
- Category cards: 165.77px × 207.5px
- 4px border radius
- Navigation arrows

### Service Carousel
- Horizontal scrolling carousel
- Service cards: 182.55px × 215.41px
- 20px border radius
- Price display and ratings
- Wishlist functionality

### Footer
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

### Users Table
- Managed by Supabase Auth
- Additional fields can be added via Supabase dashboard

## Supabase Setup

1. Create a new Supabase project
2. Run the following SQL to create tables:

```sql
-- Create categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  image TEXT NOT NULL,
  count INTEGER,
  status TEXT CHECK (status IN ('available', 'coming-soon')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create services table
CREATE TABLE services (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  image TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  price_unit TEXT NOT NULL,
  rating NUMERIC(3, 2),
  review_count INTEGER,
  location TEXT,
  category_id UUID REFERENCES categories(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- Create policies (allow public read access)
CREATE POLICY "Allow public read access on categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Allow public read access on services" ON services
  FOR SELECT USING (true);
```

## Cloudinary Setup

1. Create a Cloudinary account
2. Get your Cloud Name, API Key, and API Secret
3. Add them to your `.env.local` file
4. Images will be uploaded to the `bookngo` folder by default

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables
4. Deploy

### Other Platforms

The application can be deployed to any platform that supports Next.js:
- Netlify
- AWS Amplify
- Railway
- DigitalOcean App Platform

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, email support@bookngo.com or open an issue in the repository.

## Acknowledgments

- Design inspired by Airbnb's services page
- Built with Next.js, React, and Shadcn UI
- Database powered by Supabase
- Images managed by Cloudinary

