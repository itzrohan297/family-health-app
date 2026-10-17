import { createBrowserClient } from '@supabase/ssr'
import { sanitizeSupabaseUrl, sanitizeSupabaseKey } from './supabase-sanitize'

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const rawKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ''

export const supabaseUrl = sanitizeSupabaseUrl(rawUrl)
export const supabaseAnonKey = sanitizeSupabaseKey(rawKey)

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