# Migration Instructions: Add user_id to Services

## Current Status
The `user_id` column does not exist in the `services` table. This needs to be added before services can be linked to user accounts.

## Quick Start

### Step 1: Run SQL Migration in Supabase Dashboard

1. **Go to Supabase Dashboard**: https://supabase.com/dashboard
2. **Select your project**
3. **Navigate to SQL Editor** (left sidebar)
4. **Copy the SQL below** and paste it into the SQL Editor:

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

-- Refresh PostgREST schema cache so the column is immediately available
-- This is critical for the fix script to work
NOTIFY pgrst, 'reload schema';
```

5. **Click "Run"** to execute the SQL
6. **Wait for confirmation** that the migration succeeded
7. **Wait 10-30 seconds** for PostgREST cache to refresh

### Step 2: Run Data Migration Script

After the SQL migration completes, run:

```bash
npx tsx scripts/fix-orphaned-services-complete.ts
```

This script will:
- Verify the `user_id` column exists
- Match hosts to users by name
- Link orphaned services to user accounts
- Report the results

## What This Migration Does

1. **Adds `user_id` column** to the `services` table
   - Type: UUID
   - References: `users(id)`
   - On delete: SET NULL (preserves services if user is deleted)

2. **Creates index** on `user_id` for better query performance

3. **Refreshes PostgREST cache** so the column is immediately available

4. **Links services to users** by matching host names to user names

## Expected Results

After both steps complete:
- Services will have `user_id` populated (where host matches user)
- Service providers can login and edit their listings
- Orphaned services count will decrease significantly

## Troubleshooting

### "Column does not exist" error after running SQL
- Wait 30-60 seconds for PostgREST cache to refresh
- Try running the data migration script again

### Direct PostgreSQL connection fails
- This is expected - use the Supabase Dashboard SQL Editor instead
- The migration script uses `createAdminClient()` which works via HTTP API

### Services still orphaned after migration
- Some hosts may not have matching user accounts
- Check the script output for unmatched hosts
- Create user accounts for unmatched hosts if needed

