/**
 * Supabase Auth helper functions
 * These functions use the admin client to create and manage auth users
 */

import { createAdminClient } from './admin'

/**
 * Create a Supabase Auth user
 * Returns the user ID (auth.users.id) if successful, null otherwise
 */
export async function createAuthUser(
  email: string,
  password: string = 'defaultPassword123!',
  userMetadata?: {
    first_name?: string
    last_name?: string
    [key: string]: any
  }
): Promise<string | null> {
  try {
    const supabase = createAdminClient()

    // Check if user already exists
    try {
      const { data: existingUser, error: getUserError } = await supabase.auth.admin.getUserByEmail(email)
      if (existingUser?.user && !getUserError) {
        // User already exists, return their ID
        // Note: The trigger should have already created public.users, but we'll verify
        return existingUser.user.id
      }
    } catch (error) {
      // getUserByEmail might not be available in all Supabase versions
      // Continue to try creating the user
      console.warn('Could not check for existing user:', error)
    }

    // Create auth user with email confirmed so they can login immediately
    // The database trigger will automatically create public.users
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email so users can login immediately
      user_metadata: userMetadata || {},
      app_metadata: {
        provider: 'email',
        providers: ['email']
      }
    })

    if (error || !data?.user) {
      console.error('Error creating auth user:', error)
      return null
    }

    // Wait a moment for the trigger to create public.users
    // This is a small delay to ensure the trigger completes
    await new Promise(resolve => setTimeout(resolve, 100))

    return data.user.id
  } catch (error: any) {
    console.error('Error in createAuthUser:', error)
    return null
  }
}

/**
 * Create multiple auth users in batch
 * Returns a map of email -> user_id
 */
export async function createAuthUsersBatch(
  users: Array<{
    email: string
    password?: string
    userMetadata?: {
      first_name?: string
      last_name?: string
      [key: string]: any
    }
  }>
): Promise<Map<string, string>> {
  const userMap = new Map<string, string>()
  const batchSize = 10 // Supabase has rate limits, so we batch in small groups

  for (let i = 0; i < users.length; i += batchSize) {
    const batch = users.slice(i, i + batchSize)
    const results = await Promise.all(
      batch.map(async (user) => {
        const userId = await createAuthUser(
          user.email,
          user.password || 'defaultPassword123!',
          user.userMetadata
        )
        if (userId) {
          userMap.set(user.email, userId)
        }
        return userId
      })
    )

    // Small delay between batches to avoid rate limits
    if (i + batchSize < users.length) {
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  return userMap
}

/**
 * Update auth user metadata
 */
export async function updateAuthUserMetadata(
  userId: string,
  metadata: {
    first_name?: string
    last_name?: string
    [key: string]: any
  }
): Promise<boolean> {
  try {
    const supabase = createAdminClient()

    const { error } = await supabase.auth.admin.updateUserById(userId, {
      user_metadata: metadata,
    })

    if (error) {
      console.error('Error updating auth user metadata:', error)
      return false
    }

    return true
  } catch (error: any) {
    console.error('Error in updateAuthUserMetadata:', error)
    return false
  }
}

