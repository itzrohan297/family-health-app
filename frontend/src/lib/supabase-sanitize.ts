/**
 * Sanitizes and normalizes Supabase project URLs and API keys.
 * Guards against common configuration pitfalls:
 * - Accidental /rest/v1 or /auth/v1 subpaths pasted into project URL
 * - Accidental surrounding quotes (" or ') from .env copy-pastes
 * - Trailing slashes
 * - Accidental whitespace or newlines
 */

export function sanitizeSupabaseUrl(url: string | undefined | null): string {
  if (!url) return ''
  let clean = url.trim()
  // Strip surrounding quotes
  clean = clean.replace(/^["']+|["']+$/g, '').trim()
  // Strip accidental REST or Auth paths
  clean = clean.replace(/\/rest(\/v\d+)?\/?$/i, '')
  clean = clean.replace(/\/auth(\/v\d+)?\/?$/i, '')
  // Strip any trailing slashes
  clean = clean.replace(/\/+$/, '').trim()
  return clean
}

export function sanitizeSupabaseKey(key: string | undefined | null): string {
  if (!key) return ''
  return key.trim().replace(/^["']+|["']+$/g, '').trim()
}
