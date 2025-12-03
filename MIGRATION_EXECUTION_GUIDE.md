# Enterprise Database Refactor - Execution Guide

## Quick Start

**The migration SQL is ready!** Follow these steps:

### Step 1: Open Supabase Dashboard
1. Go to: https://supabase.com/dashboard
2. Select your project
3. Navigate to: **SQL Editor** (left sidebar)

### Step 2: Execute Migration
1. Open the file: `supabase/migrations/refactor-to-enterprise-db.sql`
2. Copy **ALL** the SQL content
3. Paste into the SQL Editor
4. Click **Run** (or press Ctrl+Enter)
5. Wait for execution to complete (may take 1-2 minutes)

### Step 3: Wait for Cache Refresh
- Wait **10-30 seconds** for PostgREST schema cache to refresh
- This is critical for the changes to be visible

### Step 4: Verify Migration
Run the verification script:
```bash
npx tsx scripts/refactor-to-enterprise-db.ts
```

Expected results:
- ✅ Hosts table removed: YES
- ✅ Customers table removed: YES
- ✅ Images have user_id: YES
- ✅ Services have user_id: YES

## What This Migration Does

1. ✅ Adds `user_id` to `images` table
2. ✅ Adds `user_id` to `qualifications` table
3. ✅ Migrates hosts → users
4. ✅ Migrates customers → users
5. ✅ Links services to users
6. ✅ Links reviews to users
7. ✅ Links images to users
8. ✅ Removes `host_id` and `customer_id` columns
9. ✅ Drops `hosts` and `customers` tables

## After Migration

### Test Your Application
1. Test service detail pages - verify user info displays
2. Test reviews - verify reviewer info displays
3. Test image uploads - verify `user_id` is set
4. Test ownership checks - verify `service.user_id` works

### Use Helper Functions
```typescript
import { 
  isServiceProvider, 
  isCustomer, 
  getServiceProviders,
  getCustomers,
  getUserWithRoles 
} from '@/lib/supabase/user-helpers'

// Check if user is a service provider
const isHost = await isServiceProvider(userId)

// Check if user is a customer
const isCustomer = await isCustomer(userId)

// Get user with both roles
const userRoles = await getUserWithRoles(userId)
```

## Troubleshooting

### If Migration Fails
1. Check error message in SQL Editor
2. Common issues:
   - Foreign key constraints: Migration handles this automatically
   - Column already exists: Migration checks and skips if exists
   - Table doesn't exist: Migration uses `IF EXISTS` checks

### If Verification Fails
1. Wait longer (up to 60 seconds) for cache refresh
2. Check Supabase Dashboard > Database > Tables
3. Verify `hosts` and `customers` tables are gone
4. Verify `images.user_id` column exists

### Rollback (If Needed)
⚠️ **This is a destructive migration!**
- Restore from database backup if needed
- Or manually recreate `hosts` and `customers` tables from backup

## Support

If you encounter issues:
1. Check the error message in Supabase SQL Editor
2. Review `README_ENTERPRISE_DB_REFACTOR.md` for details
3. Verify all foreign keys are properly set
4. Check that `user_id` values are not NULL where required

