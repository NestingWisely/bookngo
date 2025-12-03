# Enterprise-Grade Database Refactor

## Overview

This migration refactors the database to use a **single source of truth** for user data: `auth.users` → `public.users`. It removes the redundant `hosts` and `customers` tables and consolidates all user-related data into the `users` table.

## What This Migration Does

1. **Adds `user_id` to `images` table** - Tracks image ownership
2. **Adds `user_id` to `qualifications` table** - Replaces `host_id`
3. **Migrates hosts to users** - Creates user records from existing hosts
4. **Migrates services** - Links services to users via `user_id`
5. **Migrates qualifications** - Links qualifications to users via `user_id`
6. **Migrates reviews** - Links reviews to users via `user_id` (replaces `customer_id`)
7. **Migrates images** - Links images to their owners
8. **Removes redundant columns** - Drops `host_id` from services and qualifications, `customer_id` from reviews
9. **Drops redundant tables** - Removes `hosts` and `customers` tables

## How We Distinguish Hosts from Customers

**Key Principle**: A user can be BOTH a service provider (host) AND a customer!

### Service Providers (Hosts)
- **Definition**: Users who own/offer services
- **Query**: `SELECT * FROM users WHERE id IN (SELECT DISTINCT user_id FROM services WHERE user_id IS NOT NULL)`
- **Helper Function**: `getServiceProviders()` or `isServiceProvider(userId)`

### Customers
- **Definition**: Users who book/review services
- **Query**: `SELECT * FROM users WHERE id IN (SELECT DISTINCT user_id FROM reviews WHERE user_id IS NOT NULL)`
- **Helper Function**: `getCustomers()` or `isCustomer(userId)`

### Both Roles
- A user can own services AND write reviews
- Use `getUserWithRoles(userId)` to get both statuses
- The `role` field in `users` table indicates primary role preference

## Current State

Based on the verification script:
- ✅ **Services**: 19,651 (already have `user_id`)
- ✅ **Reviews**: 979,561
- ✅ **Users**: 11,314
- ⚠️ **Hosts table**: Still exists (will be removed)
- ⚠️ **Customers table**: Still exists (will be removed)
- ⚠️ **Images**: Don't have `user_id` yet (will be added)

## Migration Steps

### Step 1: Run the SQL Migration

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **SQL Editor**
4. Copy the entire contents of `supabase/migrations/refactor-to-enterprise-db.sql`
5. Paste into the SQL Editor
6. Click **Run** to execute
7. Wait for confirmation that the migration succeeded
8. Wait 10-30 seconds for PostgREST schema cache to refresh

### Step 2: Verify Migration

Run the verification script:

```bash
npx tsx scripts/refactor-to-enterprise-db.ts
```

Expected output:
- ✅ Hosts table exists: ❌ NO
- ✅ Customers table exists: ❌ NO
- ✅ Images with user_id: ✅ YES
- ✅ Services with user_id: ✅ YES

### Step 3: Test Application

1. Test service detail pages - verify user info displays correctly
2. Test review display - verify reviewer info displays correctly
3. Test image uploads - verify `user_id` is set
4. Test ownership checks - verify `service.user_id` is used

## Code Changes

### Types Updated
- ✅ Removed `Host` interface
- ✅ Updated `Service` to use `user` instead of `host`
- ✅ Updated `Qualification` to use `user_id` instead of `host_id`
- ✅ Updated `Review` to use `user_id` instead of `customer_id`
- ✅ Updated `Image` to include `user_id`

### Queries Updated
- ✅ `getService()` - Fetches `user` instead of `host`
- ✅ `getServices()` - Fetches `user` instead of `host`
- ✅ `getQualifications()` - Uses `user_id` instead of `host_id`
- ✅ Removed `getHosts()` function

### CRUD Operations Updated
- ✅ Removed all Host CRUD operations
- ✅ Removed all Customer CRUD operations
- ✅ Use User CRUD operations instead

### Components Updated
- ✅ `ServiceDetailClient` - Uses `service.user_id` instead of `service.host_id`
- ✅ `EditableServiceDetail` - Uses `service.user_id` instead of `service.host_id`
- ✅ `ServiceCoverHeader` - Uses `service.user` instead of `service.host`
- ✅ `UserInfoCard` - Uses `User` instead of `Host`
- ✅ `ServiceTable` - Displays user instead of host

## Benefits

1. **Single Source of Truth** - All user data in `users` table
2. **No Data Duplication** - Removed redundant `hosts` and `customers` tables
3. **Proper Ownership Tracking** - Images, services, reviews all linked to users
4. **Enterprise-Grade** - Clean, normalized database structure
5. **Better Performance** - Fewer joins, simpler queries
6. **Easier Maintenance** - One user table to manage

## Rollback

If you need to rollback, you would need to:
1. Restore `hosts` and `customers` tables from backup
2. Re-add `host_id` and `customer_id` columns
3. Migrate data back
4. Revert code changes

**Note**: This is a destructive migration. Make sure you have a database backup before running.

## Support

If you encounter issues:
1. Check PostgREST schema cache - wait 30 seconds and retry
2. Verify all foreign keys are properly set
3. Check that `user_id` values are not NULL where required
4. Review migration logs in Supabase Dashboard

