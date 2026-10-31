import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { sanitizeSupabaseUrl, sanitizeSupabaseKey } from './lib/supabase-sanitize'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const rawKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    ''

  const supabaseUrl = sanitizeSupabaseUrl(rawUrl)
  const supabaseAnonKey = sanitizeSupabaseKey(rawKey)

  // Gracefully proceed if Supabase credentials are not yet configured
  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        supabaseResponse = NextResponse.next({
          request,
        })
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        )
      },
    },
  })

  // IMPORTANT: getUser() securely validates token and refreshes expired sessions
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl

  // Protected dashboard routes
  const isDashboardRoute = pathname === '/dashboard' || pathname.startsWith('/dashboard/')
  const isLoginRoute = pathname === '/login'

  // 1. Unauthenticated users trying to access dashboard routes are redirected to login with next param
  if (!user && isDashboardRoute && process.env.SCREENSHOT_MODE !== '1') {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  // 2. Already-authenticated users visiting /login are redirected to dashboard to prevent re-login loops
  if (user && isLoginRoute) {
    const nextParam = request.nextUrl.searchParams.get('next') || request.nextUrl.searchParams.get('redirect')
    const destination = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard'
    const url = request.nextUrl.clone()
    url.pathname = destination
    url.searchParams.delete('next')
    url.searchParams.delete('redirect')
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images, fonts, icons (svg, png, jpg, jpeg, gif, webp, woff, woff2)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff|woff2)$).*)',
  ],
}
