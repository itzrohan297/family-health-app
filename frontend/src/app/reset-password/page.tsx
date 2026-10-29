'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  KeyRound,
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

function ResetPasswordFormContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token')
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const authType = searchParams.get('type')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)
  const [isVerifyingLink, setIsVerifyingLink] = useState(false)

  useEffect(() => {
    let isMounted = true

    // Listen for Supabase auth state changes (e.g. PASSWORD_RECOVERY event or URL hash processing)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) return
      if (event === 'PASSWORD_RECOVERY' || (session && session.user)) {
        setSessionNotice(null)
      }
    })

    const initializeRecoverySession = async () => {
      // 1. If PKCE authorization code is present in query string, exchange it for session
      if (code) {
        setIsVerifyingLink(true)
        try {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
          if (exchangeError) {
            console.warn('[Password Reset] Code exchange notice:', exchangeError.message)
          } else {
            if (isMounted) setSessionNotice(null)
          }
        } catch (e) {
          console.warn('[Password Reset] Code exchange exception:', e)
        } finally {
          if (isMounted) setIsVerifyingLink(false)
        }
      }

      // 2. If token_hash and type are present in query string, verify OTP
      if (tokenHash && authType) {
        setIsVerifyingLink(true)
        try {
          const { error: otpError } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: authType as 'recovery' | 'email' | 'invite' | 'magiclink',
          })
          if (otpError) {
            console.warn('[Password Reset] OTP verification notice:', otpError.message)
          } else {
            if (isMounted) setSessionNotice(null)
          }
        } catch (e) {
          console.warn('[Password Reset] OTP verification exception:', e)
        } finally {
          if (isMounted) setIsVerifyingLink(false)
        }
      }

      // 3. Check existing session
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (isMounted && !session?.user && !token && !code && !tokenHash) {
        // Also check if URL has hash fragment with access_token
        const hasHashToken = typeof window !== 'undefined' && window.location.hash.includes('access_token')
        if (!hasHashToken) {
          setSessionNotice(
            'Please ensure you clicked the recovery link from your email. Without an active recovery session, password updates will not succeed.'
          )
        }
      }
    }

    initializeRecoverySession()

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [token, code, tokenHash, authType])

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify and try again.')
      return
    }

    setLoading(true)

    try {
      // 1. Primary standard flow: Supabase session established via /auth/callback
      const { data, error: updateError } = await supabase.auth.updateUser({
        password,
      })

      if (!updateError && data.user) {
        setSuccess(true)
        return
      }

      // 2. Fallback: If session not detected but token parameter is present (e.g. direct mock token)
      if (token) {
        const backendUrl =
          process.env.NEXT_PUBLIC_FASTAPI_URL ||
          process.env.NEXT_PUBLIC_BACKEND_URL ||
          'http://localhost:8000'
        const res = await fetch(`${backendUrl}/auth/v1/user`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password, reset_token: token }),
        })

        if (res.ok) {
          setSuccess(true)
          return
        }

        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.message || errData.error || 'Failed to update password with recovery token')
      }

      if (updateError) {
        throw updateError
      }

      throw new Error(
        'No active password recovery session detected. Please request a fresh reset link from the Sign In page.'
      )
    } catch (err: unknown) {
      console.error('Password reset failure:', err)
      let msg =
        err instanceof Error
          ? err.message
          : 'Unable to update password. Your recovery link may have expired.'
      if (msg.toLowerCase().includes('rate limit')) {
        msg = 'Rate limit exceeded. Please wait a few moments before trying again.'
      }
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md space-y-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-10 rounded-3xl shadow-xl">
      <div className="text-center space-y-2">
        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/20">
          <KeyRound className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
          Set New Password
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Create a new, secure password for your Family Health account.
        </p>
      </div>

      {isVerifyingLink && (
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 flex items-center gap-3 text-xs text-blue-800 dark:text-blue-300">
          <Loader2 className="h-5 w-5 text-blue-500 animate-spin shrink-0" />
          <p className="leading-relaxed">Verifying recovery credentials from your link...</p>
        </div>
      )}

      {sessionNotice && !error && !success && !isVerifyingLink && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300">
          <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{sessionNotice}</p>
        </div>
      )}

      {success ? (
        <div className="space-y-6 text-center py-4">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3 text-xs text-emerald-800 dark:text-emerald-300 text-left">
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Password successfully updated!</p>
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                Your credentials have been securely refreshed. You may now proceed to sign in with your new password.
              </p>
            </div>
          </div>
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3.5 px-6 shadow-md shadow-emerald-600/20 transition-all text-sm"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <form onSubmit={handleResetSubmit} className="space-y-5">
          <div className="space-y-2">
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              New Password (Min. 6 characters)
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                id="new-password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Enter new secure password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pl-10 pr-10 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="confirm-password"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Confirm New Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
              />
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
              <AlertCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />
              <p className="leading-relaxed">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !password || !confirmPassword}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-3.5 px-6 shadow-md shadow-emerald-600/20 transition-all text-sm mt-2"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Updating Password...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                Save New Password <ArrowRight className="h-4 w-4" />
              </span>
            )}
          </button>

          <div className="text-center pt-2">
            <Link
              href="/login"
              className="text-xs text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors"
            >
              Remembered your credentials? Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex items-center justify-center p-4 sm:p-6 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-md p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600 mx-auto" />
          </div>
        }
      >
        <ResetPasswordFormContent />
      </Suspense>
    </main>
  )
}
