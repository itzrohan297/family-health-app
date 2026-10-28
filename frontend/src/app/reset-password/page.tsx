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

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [sessionNotice, setSessionNotice] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (isMounted && !session?.user && !token) {
        setSessionNotice(
          'Please ensure you clicked the recovery link from your email. Without an active recovery session, password updates will not succeed.'
        )
      }
    }
    checkSession()
    return () => {
      isMounted = false
    }
  }, [token])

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

      {sessionNotice && !error && !success && (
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
