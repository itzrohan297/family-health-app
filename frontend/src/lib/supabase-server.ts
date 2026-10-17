import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { sanitizeSupabaseUrl, sanitizeSupabaseKey } from './supabase-sanitize'

export async function createSupabaseServerClient() {
  const cookieStore = await cookies()

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const rawKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''

  const supabaseUrl = sanitizeSupabaseUrl(rawUrl)
  const supabaseAnonKey = sanitizeSupabaseKey(rawKey)

  return createServerClient(
    supabaseUrl || 'http://localhost:8080',
    supabaseAnonKey || 'anon-key-placeholder',
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if middleware is refreshing sessions.
          }
        },
      },
    }
  )
}
