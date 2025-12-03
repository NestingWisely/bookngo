# Enterprise DB Migration - Fixes Applied

## Issues Fixed

### 1. ✅ Image-to-User Linking (Step 7)
**Problem**: Migration was using URL matching (`s.image = i.url`) instead of proper `image_id` relationships.

**Fixed**: Now uses proper foreign key relationships:
- `services.image_id → images.id → services.user_id`
- `profiles.avatar_image_id → images.id → profiles.user_id`
- `service_packages.image_id → services.image_id → services.user_id`

**Code Change**:
```sql
-- OLD (WRONG):
WHERE s.image = i.url

-- NEW (CORRECT):
WHERE s.image_id = i.id
```

### 2. ✅ User Creation Constraints (Steps 3 & 6)
**Problem**: Migration tried to create users with `gen_random_uuid()` which violates foreign key constraint `users_id_fkey` (users.id must reference auth.users.id).

**Fixed**: Removed user creation. Migration now only:
- Migrates relationships for existing users
- Links hosts/customers to existing user accounts by email/name matching
- Notes that orphaned hosts/customers need manual signup

**Code Change**:
```sql
-- OLD (WRONG - violates foreign key):
INSERT INTO public.users (id, ...) SELECT gen_random_uuid() ...

-- NEW (CORRECT - only migrate relationships):
-- Skip user creation - only migrate relationships for existing users
```

### 3. ✅ Supabase Client Verification
**Problem**: No schema verification before migration.

**Fixed**: Created `scripts/verify-schema-before-migration.ts` that:
- Uses Supabase client as source of truth (not direct PostgreSQL)
- Verifies `image_id` relationships exist
- Checks that images table is properly referenced
- Provides clear warnings/errors before migration

## Migration Steps (Updated)

1. **Step 0**: Ensure `avatar_url` column exists in users table
2. **Step 1**: Add `user_id` to images table
3. **Step 2**: Add `user_id` to qualifications table
4. **Step 3**: Skip user creation (only migrate relationships)
5. **Step 4**: Migrate services (host_id → user_id)
6. **Step 5**: Migrate qualifications (host_id → user_id)
7. **Step 6**: Migrate reviews (customer_id → user_id, only for existing users)
8. **Step 7**: Link images to users via `image_id` relationships ✅ FIXED
9. **Step 8**: Remove old columns (host_id, customer_id)
10. **Step 9**: Drop hosts and customers tables

## Verification

Run before migration:
```bash
npx tsx scripts/verify-schema-before-migration.ts
```

Expected output:
- ✅ Services table uses `image_id` (images table is source of truth)
- ✅ Profiles table uses `avatar_image_id` (images table is source of truth)
- ⚠️  Warnings for columns that will be added by migration (OK)

## Ready to Execute

The migration is now fixed and ready to run in Supabase Dashboard > SQL Editor.

