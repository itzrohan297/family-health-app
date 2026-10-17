import { createBrowserClient } from '@supabase/ssr'

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const rawKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''

export const supabaseUrl = rawUrl.trim().replace(/\/+$/, '')
export const supabaseAnonKey = rawKey.trim()

if (!supabaseUrl || !supabaseAnonKey) {
  if (typeof window !== 'undefined') {
    console.warn(
      '[Supabase Notice] NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is not defined in environment variables.'
    )
  }
}

// Fallback to localhost endpoint during build / development if unconfigured
export const supabase = createBrowserClient(
  supabaseUrl || 'http://localhost:8080',
  supabaseAnonKey || 'anon-key-placeholder'
)