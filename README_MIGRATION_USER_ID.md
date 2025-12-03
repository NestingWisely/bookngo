# Migration: Add user_id to Services Table

This migration adds a `user_id` column to the `services` table so that service providers can login and edit their listings.

## Why This Migration is Needed

Currently, services use `host_id` which references the `hosts` table. However, for service providers to login and edit their listings, we need a direct relationship to the `users` table. This migration:

1. Adds a `user_id` column to the `services` table
2. Matches hosts to users by name
3. Populates the `user_id` field for matched services

## How to Run

### Option 1: Run SQL in Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `supabase/migrations/add-user-id-to-services.sql`
4. Click **Run**

### Option 2: Use Supabase CLI

```bash
supabase db push
```

## After Running the Migration

Once the SQL migration is complete, run the data migration script:

```bash
npx tsx scripts/migrate-services-to-user-ownership.ts
```

This script will:
- Match hosts to users by name
- Update services with the matched `user_id`
- Report on the results

## Results

After running both steps, you should see:
- Services with `user_id` populated
- Service providers can now login and edit their listings

## Next Steps

After the migration is complete, update the code to use `service.user_id` instead of `service.host_id` for ownership checks.

