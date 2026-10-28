import { NextResponse } from 'next/server'
import { createSupabaseRouteClient } from '@/lib/supabase-server'
import type { EmailOtpType } from '@supabase/supabase-js'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') // 'recovery' | 'email' | 'magiclink'
  const errorParam = searchParams.get('error_description') || searchParams.get('error')

  // Resolve external public origin when behind reverse proxies (like Vercel)
  const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim()
  const forwardedProto = request.headers.get('x-forwarded-proto') || 'https'
  const isLocal = process.env.NODE_ENV === 'development'
  const baseUrl = !isLocal && forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin

  if (errorParam) {
    console.error('[Auth Callback] Provider error received:', errorParam)
    return NextResponse.redirect(`${baseUrl}/login?error=${encodeURIComponent(errorParam)}`)
  }

  // Sanitize next destination to prevent open-redirect vulnerabilities
  let safeNext = next
  if (safeNext.startsWith('http://') || safeNext.startsWith('https://')) {
    try {
      const parsed = new URL(safeNext)
      if (parsed.origin === baseUrl) {
        safeNext = parsed.pathname + parsed.search
      } else {
        safeNext = '/dashboard'
      }
    } catch {
      safeNext = '/dashboard'
    }
  }
  if (safeNext.startsWith('//')) {
    safeNext = '/dashboard'
  }
  const destination = safeNext.startsWith('/') ? safeNext : `/${safeNext}`

  // 1. PKCE Authorization Code Exchange (Default for Magic Link, Password Reset, Google OAuth, and Email Confirmations)
  if (code) {
    try {
      const redirectResponse = NextResponse.redirect(`${baseUrl}${destination}`)
      const supabase = await createSupabaseRouteClient(redirectResponse)
      const { error } = await supabase.auth.exchangeCodeForSession(code)

      if (!error) {
        // Successfully exchanged code for session cookie; cookies are explicitly attached to redirectResponse
        return redirectResponse
      }

      console.error('[Auth Callback] Code exchange error:', error)
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent(error.message || 'Authorization code has expired or is invalid')}`
      )
    } catch (err: unknown) {
      console.error('[Auth Callback] Unexpected exchange exception:', err)
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent('Authentication callback failed. Please sign in again.')}`
      )
    }
  }

  // 2. Token Hash Verification (Supported for token_hash auth links)
  if (tokenHash && type) {
    try {
      const redirectResponse = NextResponse.redirect(`${baseUrl}${destination}`)
      const supabase = await createSupabaseRouteClient(redirectResponse)
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      })

      if (!error) {
        return redirectResponse
      }

      console.error('[Auth Callback] OTP verification error:', error)
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent(error.message || 'Verification token has expired')}`
      )
    } catch (err: unknown) {
      console.error('[Auth Callback] OTP verify exception:', err)
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent('Token verification failed. Please try again.')}`
      )
    }
  }

  // Fallback to dashboard or login
  return NextResponse.redirect(`${baseUrl}/login`)
}
