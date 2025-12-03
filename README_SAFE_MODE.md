# Safe Mode - Preventing Accidental Script Execution

## Overview

Safe Mode is a protection mechanism that prevents all scripts from accessing your Supabase database. This is useful when you want to ensure no scripts can accidentally run against your production database.

## How to Enable Safe Mode

Add this line to your `.env.local` file:

```env
SAFE_MODE=1
```

Or:

```env
SAFE_MODE=true
```

## What Happens When Safe Mode is Enabled

When Safe Mode is enabled, any script that tries to use `createAdminClient()` will immediately throw an error and stop execution:

```
Error: SAFE_MODE is enabled. Database access is blocked to prevent accidental script execution.
To disable, remove SAFE_MODE from your .env.local file or set it to 0.
```

## How to Disable Safe Mode

1. Remove the `SAFE_MODE` line from `.env.local`, OR
2. Set `SAFE_MODE=0` in `.env.local`

## Additional Protection Methods

### Method 1: Disable Environment Variables

You can also disable database access by removing or blanking the Supabase keys in `.env.local`:

```env
# NEXT_PUBLIC_SUPABASE_URL=
# SUPABASE_SERVICE_ROLE_KEY=
# SUPABASE_PASSWORD=
```

### Method 2: Rename .env.local

Rename `.env.local` to `.env.local.disabled` to prevent scripts from loading environment variables.

### Method 3: Rotate Supabase Keys

In your Supabase Dashboard:
1. Go to Project Settings → API
2. Rotate your Service Role Key and Anon Key
3. Only update the keys in trusted environments (production apps)
4. Leave local `.env.local` with old/invalid keys

## Best Practices

1. **Always enable Safe Mode** when not actively developing database scripts
2. **Use separate Supabase projects** for development/testing vs production
3. **Review scripts** before running them, especially destructive operations
4. **Use transactions** in SQL scripts so you can rollback if needed
5. **Test scripts** on a development database first

## Scripts Affected

All scripts that use `createAdminClient()` from `@/lib/supabase/admin` will be blocked when Safe Mode is enabled, including:

- Database migration scripts
- Data seeding scripts
- Cleanup scripts
- Analysis/check scripts
- Any custom scripts using the admin client

## Example Usage

```typescript
// This will throw an error if SAFE_MODE=1
import { createAdminClient } from '@/lib/supabase/admin'

const supabase = createAdminClient() // ❌ Error if Safe Mode enabled
```

