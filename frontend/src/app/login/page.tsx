'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  HeartPulse,
  ShieldCheck,
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  FileText,
  Activity,
  UserCheck,
  AlertCircle,
  KeyRound,
  Send,
  Loader2,
  Clock,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

type AuthMode = 'signin' | 'signup' | 'forgot' | 'magiclink'

interface ParsedAuthError {
  text: string
  isRateLimit: boolean
  isExistingUser?: boolean
}

function GoogleIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  )
}

interface AuthErrorShape {
  message?: string
  code?: string
  error_code?: string
  status?: number
  statusCode?: number
}

function parseAuthError(err: unknown, mode: AuthMode, origin: string): ParsedAuthError {
  const authErr = err as AuthErrorShape | null | undefined
  const rawMsg = (authErr?.message || (typeof err === 'string' ? err : '')).toLowerCase()
  const code = (authErr?.code || authErr?.error_code || '').toLowerCase()
  const status = authErr?.status || authErr?.statusCode

  // 1. Rate Limit Checks (Supabase free-tier project rate limit: 3-4 emails/hr)
  if (
    rawMsg.includes('rate limit') ||
    rawMsg.includes('over_email_send_rate_limit') ||
    rawMsg.includes('over_request_rate_limit') ||
    rawMsg.includes('too many requests') ||
    code.includes('over_email_send_rate_limit') ||
    code.includes('over_request_rate_limit') ||
    status === 429
  ) {
    return {
      text: "Email rate limit reached. Supabase's default email service restricts outbound emails to 3–4 per hour. Please wait a few minutes before trying again. If you already have an account, you can sign in directly with your password.",
      isRateLimit: true,
    }
  }

  // 2. User Already Exists
  if (
    rawMsg.includes('already registered') ||
    rawMsg.includes('user_already_exists') ||
    rawMsg.includes('already in use') ||
    code.includes('user_already_exists')
  ) {
    return {
      text: 'An account with this email address already exists. Please sign in with your password, or use "Forgot password?" to reset it.',
      isRateLimit: false,
      isExistingUser: true,
    }
  }

  // 3. Email Not Confirmed
  if (rawMsg.includes('email not confirmed') || code.includes('email_not_confirmed')) {
    return {
      text: 'Your email address has not been confirmed yet. Supabase requires email verification before first login. Please check your inbox (and spam folder) for the activation link.',
      isRateLimit: false,
    }
  }

  // 4. Invalid Login Credentials
  if (
    rawMsg.includes('invalid login credentials') ||
    rawMsg.includes('invalid_grant') ||
    code.includes('invalid_credentials')
  ) {
    return {
      text: 'Invalid email or password. If you registered recently, please confirm your email first by clicking the activation link sent to your inbox. You can also click "Forgot password?" to reset it.',
      isRateLimit: false,
    }
  }

  // 5. Allowlist / Path Mismatch
  if (rawMsg.includes('redirect_uri_mismatch') || rawMsg.includes('redirect url')) {
    return {
      text: `Supabase Redirect Allowlist Notice: Please whitelist "${origin}/**" in your Supabase Dashboard under Authentication -> URL Configuration -> Redirect URLs.`,
      isRateLimit: false,
    }
  }

  // 5b. OAuth / Google Provider Specific Errors
  if (rawMsg.includes('unsupported provider') || rawMsg.includes('provider is not enabled')) {
    return {
      text: 'Google Sign-In is not enabled on this Supabase project. Please verify that Google provider is enabled in the Supabase Dashboard under Authentication -> Providers -> Google.',
      isRateLimit: false,
    }
  }

  if (
    rawMsg.includes('access_denied') ||
    rawMsg.includes('user cancelled') ||
    rawMsg.includes('canceled') ||
    rawMsg.includes('cancelled')
  ) {
    return {
      text: 'Google Sign-In was cancelled or access was denied.',
      isRateLimit: false,
    }
  }

  // 6. Network / Fetch Failures
  if (rawMsg.includes('failed to fetch') || rawMsg.includes('fetch failed')) {
    return {
      text: 'Unable to reach the authentication service. Please check your internet connection or try again.',
      isRateLimit: false,
    }
  }

  return {
    text: authErr?.message || 'An unexpected authentication error occurred. Please try again.',
    isRateLimit: false,
  }
}

function isRedirectRejection(msg?: string): boolean {
  if (!msg) return false
  const m = msg.toLowerCase()
  return (
    m.includes('invalid path') ||
    m.includes('redirect') ||
    m.includes('allowlist') ||
    m.includes('not allowed') ||
    m.includes('uri')
  )
}

function LoginFormContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [mode, setMode] = useState<AuthMode>('signin')

  // Form inputs
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Status & states
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sessionUser, setSessionUser] = useState<string | null>(null)
  const [cooldownSeconds, setCooldownSeconds] = useState(0)

  // Initialize and tick cooldown timer from sessionStorage
  useEffect(() => {
    const checkCooldown = () => {
      if (typeof window === 'undefined') return
      const expiry = sessionStorage.getItem('auth_email_cooldown_expiry')
      if (expiry) {
        const remaining = Math.max(0, Math.ceil((parseInt(expiry, 10) - Date.now()) / 1000))
        setCooldownSeconds(remaining)
        if (remaining === 0) {
          sessionStorage.removeItem('auth_email_cooldown_expiry')
        }
      }
    }

    checkCooldown()
    const timer = setInterval(checkCooldown, 1000)
    return () => clearInterval(timer)
  }, [])

  const startCooldown = (seconds = 60) => {
    if (typeof window === 'undefined') return
    const expiry = Date.now() + seconds * 1000
    sessionStorage.setItem('auth_email_cooldown_expiry', expiry.toString())
    setCooldownSeconds(seconds)
  }

  // Read error/message from URL params (e.g. from /auth/callback)
  useEffect(() => {
    const errorParam = searchParams.get('error')
    const messageParam = searchParams.get('message')
    if (errorParam || messageParam) {
      const timer = setTimeout(() => {
        if (errorParam) {
          setError(decodeURIComponent(errorParam))
        }
        if (messageParam) {
          setMessage(decodeURIComponent(messageParam))
        }
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  const nextDestination = useCallback(() => {
    const next = searchParams.get('next') || searchParams.get('redirect')
    return next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'
  }, [searchParams])

  // Check active session on mount
  useEffect(() => {
    let ignore = false

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession()
      if (ignore) return
      if (data.session?.user) {
        setSessionUser(data.session.user.email || 'Authenticated User')
      }
    }

    checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (ignore) return
      if (event === 'SIGNED_IN' && session?.user) {
        setSessionUser(session.user.email || 'Authenticated User')
        router.push(nextDestination())
        router.refresh()
      } else if (event === 'SIGNED_OUT') {
        setSessionUser(null)
      }
    })

    return () => {
      ignore = true
      subscription.unsubscribe()
    }
  }, [nextDestination, router])

  // 0. Sign In with Google OAuth (1-Click Medical Access)
  const handleGoogleSignIn = async () => {
    setError('')
    setMessage('')
    setGoogleLoading(true)

    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const nextDest = nextDestination()
      const callbackUrl = origin ? `${origin}/auth/callback?next=${encodeURIComponent(nextDest)}` : undefined

      let { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      // Graceful fallback if custom redirect is rejected by Supabase allowlist
      if (authError && isRedirectRejection(authError.message)) {
        console.warn(
          `[Auth Notice] Custom redirect URL ${callbackUrl} rejected by Supabase allowlist. Retrying with project Site URL...`
        )
        const retryResult = await supabase.auth.signInWithOAuth({
          provider: 'google',
        })
        if (retryResult.error) {
          authError = retryResult.error
        } else {
          authError = null
        }
      }

      if (authError) {
        throw authError
      }
    } catch (err: unknown) {
      console.error('[Auth Error] Google sign-in failed:', err)
      const parsed = parseAuthError(err, mode, typeof window !== 'undefined' ? window.location.origin : '')
      setError(parsed.text)
      setGoogleLoading(false)
    }
  }

  // 1. Sign In with Email & Password (Primary Recommended Flow)
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }

    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (authError) {
        const origin = typeof window !== 'undefined' ? window.location.origin : ''
        const parsed = parseAuthError(authError, 'signin', origin)
        setError(parsed.text)
        if (parsed.isRateLimit) {
          startCooldown(60)
        }
      } else if (data.session) {
        setMessage('Signed in successfully! Redirecting to your sanctuary...')
        router.push(nextDestination())
        router.refresh()
      }
    } catch (err: unknown) {
      console.error('Sign-in error:', err)
      setError('An unexpected error occurred during sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // 2. Sign Up with Email & Password
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter.')
      return
    }

    if (cooldownSeconds > 0) {
      setError(`Please wait ${cooldownSeconds} seconds before submitting another registration request.`)
      return
    }

    setLoading(true)

    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const emailRedirectTo = origin ? `${origin}/auth/callback?next=/dashboard` : undefined

      let { data, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName.trim() || undefined,
          },
        },
      })

      // Graceful fallback: If Supabase rejects custom emailRedirectTo due to allowlist, retry without it
      if (authError && isRedirectRejection(authError.message)) {
        console.warn(
          `[Auth Notice] Custom redirect URL ${emailRedirectTo} rejected by Supabase allowlist. Retrying with project Site URL...`
        )
        const retryResult = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || undefined,
            },
          },
        })
        if (!retryResult.error) {
          authError = null
          data = retryResult.data
        } else {
          authError = retryResult.error
        }
      }

      if (authError) {
        const parsed = parseAuthError(authError, 'signup', origin)
        setError(parsed.text)
        if (parsed.isRateLimit) {
          startCooldown(60)
        }
        if (parsed.isExistingUser) {
          setMode('signin')
        }
        return
      }

      // Detect if user already exists: when email confirmation is enabled, Supabase returns
      // data.user with empty identities array (identities: []) to prevent account duplication
      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError('An account with this email address already exists. Please sign in with your password, or use "Forgot password?" to reset it.')
        setMode('signin')
        return
      }

      if (data?.session) {
        setMessage('Account created successfully! Redirecting to your dashboard...')
        router.push(nextDestination())
        router.refresh()
      } else {
        startCooldown(60)
        setMessage(
          'Registration initiated! If email confirmation is enabled on your project, please check your inbox (and spam folder) to activate your account.'
        )
        setMode('signin')
      }
    } catch (err: unknown) {
      console.error('Sign-up error:', err)
      setError('An error occurred during account creation. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // 3. Forgot Password / Send Reset Link
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    if (cooldownSeconds > 0) {
      setError(`Please wait ${cooldownSeconds} seconds before requesting another password reset link.`)
      return
    }

    setLoading(true)

    try {
      const origin = typeof window !== 'undefined' ? window.location.origin.replace(/\/+$/, '') : ''
      const callbackUrl = origin ? `${origin}/auth/callback?next=/reset-password` : undefined
      const directResetUrl = origin ? `${origin}/reset-password` : undefined

      // Attempt 1: With the dedicated PKCE auth callback URL
      let { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: callbackUrl,
      })

      // Attempt 2: If rejected, retry with direct /reset-password route
      if (resetError && isRedirectRejection(resetError.message) && directResetUrl) {
        console.warn(
          `[Auth Notice] Custom redirect URL ${callbackUrl} rejected by Supabase allowlist. Retrying with direct ${directResetUrl}...`
        )
        const directResult = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: directResetUrl,
        })
        if (!directResult.error) {
          resetError = null
        } else {
          resetError = directResult.error
        }
      }

      // Attempt 3: If still rejected by allowlist, retry without explicit redirectTo so Supabase uses default Site URL
      if (resetError && isRedirectRejection(resetError.message)) {
        console.warn(
          `[Auth Notice] Custom redirect rejected by Supabase allowlist. Retrying with project default Site URL...`
        )
        const retryResult = await supabase.auth.resetPasswordForEmail(cleanEmail)
        if (!retryResult.error) {
          resetError = null
        } else {
          resetError = retryResult.error
        }
      }

      if (resetError) {
        const parsed = parseAuthError(resetError, 'forgot', origin)
        setError(parsed.text)
        if (parsed.isRateLimit) {
          startCooldown(60)
        }
      } else {
        startCooldown(60)
        setMessage(
          'Password recovery instructions dispatched! Check your email inbox for the reset link.'
        )
      }
    } catch (err: unknown) {
      console.error('Password reset error:', err)
      setError('An error occurred while requesting password reset.')
    } finally {
      setLoading(false)
    }
  }

  // 4. Optional Magic Link (Secondary Option)
  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMessage('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }

    if (cooldownSeconds > 0) {
      setError(`Please wait ${cooldownSeconds} seconds before requesting another magic link.`)
      return
    }

    setLoading(true)

    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const callbackUrl = origin ? `${origin}/auth/callback?next=/dashboard` : undefined

      let { error: authError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          emailRedirectTo: callbackUrl,
        },
      })

      // Fallback if custom redirect rejected by allowlist
      if (authError && isRedirectRejection(authError.message)) {
        console.warn(
          `[Auth Notice] Custom redirect URL ${callbackUrl} rejected by Supabase allowlist. Retrying with project Site URL...`
        )
        const retryResult = await supabase.auth.signInWithOtp({
          email: cleanEmail,
        })
        if (!retryResult.error) {
          authError = null
        } else {
          authError = retryResult.error
        }
      }

      if (authError) {
        const parsed = parseAuthError(authError, 'magiclink', origin)
        setError(parsed.text)
        if (parsed.isRateLimit) {
          startCooldown(60)
        }
      } else {
        startCooldown(60)
        setMessage('Magic link generated! Check your email inbox to sign in instantly.')
      }
    } catch (err: unknown) {
      console.error('Magic link error:', err)
      setError('Unable to connect to authentication service.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md space-y-6 bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-8 sm:p-10 rounded-2xl shadow-xl">
      {/* Active Session State */}
      {sessionUser ? (
        <div className="space-y-6 text-center py-4">
          <div className="h-16 w-16 rounded-full bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] flex items-center justify-center mx-auto border border-[#006241]/20">
            <UserCheck className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1D1D1F] dark:text-white">Welcome Back!</h2>
            <p className="text-xs text-[#64666A] dark:text-[#868685] mt-1">
              You are currently authenticated as{' '}
              <span className="font-semibold text-[#006241] dark:text-[#9FE870]">
                {sessionUser}
              </span>
              .
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push(nextDestination())}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#006241] hover:bg-[#123F3A] text-white font-semibold py-3.5 px-6 shadow-sm active:scale-95 transition-all text-sm cursor-pointer"
          >
            <span>Go to Health Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header & Mode Switcher */}
          <div>
            <h2 className="text-2xl font-bold text-[#1D1D1F] dark:text-white tracking-tight">
              {mode === 'signin' && 'Sign in to your Vault'}
              {mode === 'signup' && 'Create your Health Account'}
              {mode === 'forgot' && 'Reset your Password'}
              {mode === 'magiclink' && 'Sign in with Magic Link'}
            </h2>
            <p className="text-xs text-[#64666A] dark:text-[#868685] mt-1 leading-relaxed">
              {mode === 'signin' && 'Enter your email and password to access your family records.'}
              {mode === 'signup' && 'Register a new account with email and password to get started.'}
              {mode === 'forgot' &&
                'Enter your email address to receive password recovery instructions.'}
              {mode === 'magiclink' &&
                'Enter your email to receive an instant passwordless login link.'}
            </p>
          </div>

          {/* Primary Mode Tabs (Sign In / Register) */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-[#F6F5F4] dark:bg-[#0F2420] rounded-full text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode('signin')
                  setError('')
                  setMessage('')
                }}
                className={`py-2 rounded-full transition-all cursor-pointer active:scale-95 ${
                  mode === 'signin'
                    ? 'bg-[#006241] text-white shadow-sm font-bold'
                    : 'text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError('')
                  setMessage('')
                }}
                className={`py-2 rounded-full transition-all cursor-pointer active:scale-95 ${
                  mode === 'signup'
                    ? 'bg-[#006241] text-white shadow-sm font-bold'
                    : 'text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Google One-Click Sign-In (Available for both Sign In and Sign Up) */}
          {(mode === 'signin' || mode === 'signup') && (
            <div className="space-y-4 pt-1">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading || googleLoading}
                className="w-full inline-flex items-center justify-center gap-3 rounded-full border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] hover:bg-[#F6F5F4] text-[#1D1D1F] dark:text-white font-semibold py-3 px-5 shadow-sm active:scale-95 transition-all text-sm disabled:opacity-50 cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#006241]" />
                ) : (
                  <GoogleIcon className="h-4 w-4 shrink-0" />
                )}
                <span>
                  {googleLoading
                    ? 'Connecting to Google...'
                    : mode === 'signup'
                    ? 'Sign up with Google'
                    : 'Sign in with Google'}
                </span>
              </button>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-[#E1DCD3] dark:border-white/10 w-full" />
                <span className="bg-white dark:bg-[#16332E] px-3 text-[11px] uppercase tracking-wider text-[#64666A] font-medium absolute">
                  or continue with email
                </span>
              </div>
            </div>
          )}

          {/* FORM: Sign In (Email + Password) */}
          {mode === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="signin-email"
                  className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="signin-email"
                    type="email"
                    required
                    placeholder="pandeyrohan130@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="signin-password"
                    className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot')
                      setError('')
                      setMessage('')
                    }}
                    className="text-xs text-[#006241] dark:text-[#9FE870] hover:underline font-medium cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-10 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || !password}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#006241] hover:bg-[#123F3A] disabled:opacity-50 text-white font-semibold py-3.5 px-6 shadow-sm active:scale-95 transition-all text-sm mt-2 cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E3FAF2]" /> Signing In...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Sign In <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </button>
            </form>
          )}

          {/* FORM: Sign Up */}
          {mode === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF]"
                >
                  Full Name (Optional)
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-[#697873]" />
                  <input
                    id="signup-name"
                    type="text"
                    placeholder="Your Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] pl-10 pr-4 py-3 text-sm text-[#263633] dark:text-[#EEF4EF] placeholder:text-[#697873]/60 focus:border-[#237C70] focus:ring-2 focus:ring-[#237C70]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF]"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="signup-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Password (Min. 6 characters)
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Create secure password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-10 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3.5 text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="signup-confirm-password"
                  className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="signup-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || !password || !confirmPassword || cooldownSeconds > 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#006241] hover:bg-[#123F3A] disabled:opacity-50 text-white font-semibold py-3.5 px-6 shadow-sm active:scale-95 transition-all text-sm mt-2 cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E3FAF2]" /> Creating Account...
                  </span>
                ) : cooldownSeconds > 0 ? (
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Please wait {cooldownSeconds}s
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Create Account <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </button>
            </form>
          )}

          {/* FORM: Forgot Password */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="forgot-email"
                  className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    placeholder="Enter your registered email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || cooldownSeconds > 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#006241] hover:bg-[#123F3A] disabled:opacity-50 text-white font-semibold py-3.5 px-6 shadow-sm active:scale-95 transition-all text-sm cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E3FAF2]" /> Sending Instructions...
                  </span>
                ) : cooldownSeconds > 0 ? (
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Resend available in {cooldownSeconds}s
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Send Reset Link <Send className="h-4 w-4" />
                  </span>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setError('')
                    setMessage('')
                  }}
                  className="text-xs text-[#006241] dark:text-[#9FE870] hover:underline font-medium cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* FORM: Optional Magic Link */}
          {mode === 'magiclink' && (
            <form onSubmit={handleMagicLink} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="magic-email"
                  className="block text-xs font-semibold text-[#1D1D1F] dark:text-white"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[#64666A]" />
                  <input
                    id="magic-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] pl-10 pr-4 py-3 text-sm text-[#1D1D1F] dark:text-white placeholder:text-[#64666A]/60 focus:border-[#006241] focus:ring-2 focus:ring-[#006241]/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || cooldownSeconds > 0}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#006241] hover:bg-[#123F3A] disabled:opacity-50 text-white font-semibold py-3.5 px-6 shadow-sm active:scale-95 transition-all text-sm cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#E3FAF2]" /> Sending Magic Link...
                  </span>
                ) : cooldownSeconds > 0 ? (
                  <span className="flex items-center gap-2">
                    <Clock className="h-4 w-4" /> Resend available in {cooldownSeconds}s
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Send Magic Link <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin')
                    setError('')
                    setMessage('')
                  }}
                  className="text-xs text-[#006241] dark:text-[#9FE870] hover:underline font-medium cursor-pointer"
                >
                  Sign in with Password instead
                </button>
              </div>
            </form>
          )}

          {/* Notifications & Feedback */}
          {message && (
            <div className="p-4 rounded-2xl bg-[#E3FAF2] dark:bg-[#123F3A]/60 border border-[#006241]/30 flex items-start gap-3 text-xs text-[#006241] dark:text-[#9FE870]">
              <CheckCircle2 className="h-5 w-5 text-[#006241] dark:text-[#9FE870] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{message}</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex flex-col gap-2.5 text-xs text-[#DC2626] dark:text-rose-300">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-[#DC2626] shrink-0 mt-0.5" />
                <p className="leading-relaxed flex-1">{error}</p>
              </div>
              {/* Contextual Action: Account already exists */}
              {error.toLowerCase().includes('already exists') && mode === 'signup' && (
                <div className="pl-8 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin')
                      setError('')
                      setMessage('')
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006241] dark:text-[#9FE870] hover:underline cursor-pointer"
                  >
                    <span>Click here to Sign In with your password &rarr;</span>
                  </button>
                </div>
              )}
              {/* Contextual Action: Incorrect password */}
              {error.toLowerCase().includes('forgot password') && mode === 'signin' && (
                <div className="pl-8 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot')
                      setError('')
                      setMessage('')
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006241] dark:text-[#9FE870] hover:underline cursor-pointer"
                  >
                    <span>Reset your password now &rarr;</span>
                  </button>
                </div>
              )}
              {/* Contextual Help: Rate limit notice */}
              {error.toLowerCase().includes('rate limit') && (
                <div className="pl-8 pt-1.5 text-[11px] text-slate-600 dark:text-slate-400 border-t border-rose-200/50 dark:border-rose-900/50 space-y-1">
                  <p>
                    <strong>Tip:</strong> If you already know your password, you can sign in directly on the <strong>Sign In</strong> tab without waiting for an email.
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Supabase free tier limits built-in email sends to 3–4/hour across the project.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Optional Magic Link Toggle */}
          {mode === 'signin' && (
            <div className="pt-2 text-center border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('magiclink')
                  setError('')
                  setMessage('')
                }}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Prefer passwordless sign in? Use Magic Link</span>
              </button>
            </div>
          )}

          <div className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
            <p>Encrypted credentials and Row-Level Security isolation active.</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col justify-between font-sans text-[#263633] dark:text-[#EEF4EF]">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-60px)]">
        {/* Left Side: Healthcare Sanctuary Branding Banner */}
        <div className="lg:col-span-6 xl:col-span-7 bg-gradient-to-br from-[#123F3A] via-[#1A544D] to-[#0D1C1A] p-8 sm:p-12 lg:p-16 text-white flex flex-col justify-between relative overflow-hidden">
          {/* Ambient Lighting */}
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-[#237C70]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 bg-[#DDF2E8]/10 rounded-full blur-3xl pointer-events-none" />

          {/* Header Brand */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-[#123F3A] to-[#237C70] p-0.5 shadow-lg shadow-[#123F3A]/30 flex items-center justify-center border border-[#DDF2E8]/30">
              <div className="h-full w-full bg-[#123F3A]/40 rounded-[14px] flex items-center justify-center backdrop-blur-sm">
                <HeartPulse className="h-7 w-7 text-[#DDF2E8]" />
              </div>
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-white">
                Family Health
              </span>
              <p className="text-xs text-[#DDF2E8] font-bold tracking-wide uppercase">
                A Calm Healthcare Sanctuary
              </p>
            </div>
          </div>

          {/* Main Hero Copy */}
          <div className="relative z-10 max-w-xl my-12 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-500/30 backdrop-blur-md">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>HIPAA-Grade Privacy &amp; Local Intelligence</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Instant, Password-Protected Family Health Access
            </h1>

            <p className="text-base text-slate-300 leading-relaxed">
              Consolidate multi-page medical records, monitor laboratory biomarker trends, receive AI diagnostic summaries, manage medicine schedules, and maintain instant emergency QR profiles.
            </p>

            {/* Feature Bullet Points */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
                <FileText className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Multi-Page OCR &amp; AI</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Automated extraction with exact page traceability.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 p-3.5 backdrop-blur-sm">
                <Activity className="h-5 w-5 text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Medicines &amp; Safety</h4>
                  <p className="text-[11px] text-slate-300 mt-0.5">Photo scanner, dose logging, &amp; interaction checks.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Trust Disclaimer */}
          <div className="relative z-10 border-t border-white/10 pt-6 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
            <span>© 2026 FamilyHealth App. End-to-end encrypted storage.</span>
            <span className="flex items-center gap-1 text-emerald-300">
              <Lock className="h-3.5 w-3.5" /> Row-Level Security Protected
            </span>
          </div>
        </div>

        {/* Right Side: Authentication Card */}
        <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <Suspense fallback={
            <div className="w-full max-w-md p-8 bg-white dark:bg-[#122825] rounded-2xl border border-[#E3EAE5] dark:border-white/10 text-center shadow-card">
              <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mx-auto" />
            </div>
          }>
            <LoginFormContent />
          </Suspense>
        </div>
      </div>
    </main>
  )
}