import { supabase } from '@/lib/supabase'

const pendingSyncMap = new Map<string, Promise<void>>()

export async function ensureUserProfileExists(): Promise<void> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) return

  // Deduplicate in-flight sync requests for the exact same user ID
  if (pendingSyncMap.has(user.id)) {
    return pendingSyncMap.get(user.id)
  }

  const syncPromise = (async () => {
    try {
      // 1. Check if profile row already exists in public.users
      const { data: profile } = await supabase
        .from('users')
        .select('id')
        .eq('id', user.id)
        .maybeSingle()

      if (profile) {
        // Profile exists; no further action needed
        return
      }

      // 2. Profile does not exist -> attempt frontend upsert
      const phoneOrId = user.phone || user.email || user.id
      const userName =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split('@')[0] ||
        'User'

      const { error: insertError } = await supabase
        .from('users')
        .upsert(
          [
            {
              id: user.id,
              name: userName,
              phone_number: phoneOrId,
            },
          ],
          { onConflict: 'id' }
        )

      if (insertError) {
        // Fall back to backend sync endpoint if direct frontend RLS/unique constraint restricted upsert
        try {
          const backendUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000'
          await fetch(`${backendUrl}/api/users/sync-profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: user.id,
              name: userName,
              phone_number: phoneOrId,
            }),
          })
        } catch {
          // Ignore offline fallback error
        }
      }
    } finally {
      pendingSyncMap.delete(user.id)
    }
  })()

  pendingSyncMap.set(user.id, syncPromise)
  return syncPromise
}
