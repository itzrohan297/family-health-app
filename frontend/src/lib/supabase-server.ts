import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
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

/**
 * Creates a Supabase client specifically for Next.js Route Handlers (e.g. auth callbacks)
 * where session cookies must be explicitly written onto the outgoing NextResponse object.
 */
export async function createSupabaseRouteClient(response: NextResponse) {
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
          cookiesToSet.forEach(({ name, value, options }) => {
            try {
              cookieStore.set(name, value, options)
            } catch {
              // Ignore if cookieStore cannot be modified directly
            }
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )
}
