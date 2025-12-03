# Fix Orphaned Services - Complete Guide

## Problem
Most services (19,651) are "orphaned" - they don't have a `user_id` linked, so service providers can't log in and edit their listings.

## Root Cause
The `user_id` column either doesn't exist or Supabase's schema cache hasn't been refreshed.

## Solution (2 Steps)

### Step 1: Run SQL Migration

**You MUST run this SQL in Supabase SQL Editor first:**

1. Go to: https://supabase.com/dashboard
2. Select your project
3. Navigate to **SQL Editor**
4. Copy and paste this SQL:

```sql
-- Migration: Add user_id column to services table for user ownership
-- This allows service providers to login and edit their listings

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'services' 
    AND column_name = 'user_id'
  ) THEN
    ALTER TABLE services 
    ADD COLUMN user_id UUID REFERENCES users(id) ON DELETE SET NULL;
    
    CREATE INDEX IF NOT EXISTS idx_services_user_id ON services(user_id);
    
    RAISE NOTICE 'user_id column added to services table';
  ELSE
    RAISE NOTICE 'user_id column already exists in services table';
  END IF;
END $$;

-- Refresh PostgREST schema cache (if column already existed)
NOTIFY pgrst, 'reload schema';
```

5. Click **Run**
6. Wait for success message

### Step 2: Run Fix Script

After the SQL migration is complete, run:

```bash
npx tsx scripts/fix-orphaned-services.ts
```

This will:
- Match hosts to users by name
- Link services to user accounts
- Report on results

## Expected Results

- **Services linked**: ~104 services (based on matched hosts)
- **Still orphaned**: ~19,547 services (hosts without matching user accounts)
- **Success rate**: ~100% for services with matching hosts

## If Schema Cache Error Persists

If you still get "Could not find the 'user_id' column" errors:

1. Wait 1-2 minutes after running the SQL
2. Try running the fix script again
3. Or manually refresh in Supabase Dashboard > Settings > API > Reload Schema

## Next Steps After Fix

1. Services with `user_id` can now be edited by their owners
2. For remaining orphaned services, you'll need to:
   - Create user accounts for the hosts
   - Or manually link services to existing users
   - Or leave them as-is (they'll be view-only)

