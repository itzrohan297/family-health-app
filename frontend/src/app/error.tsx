'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  RotateCcw,
  Home,
  ShieldCheck,
  HeartPulse,
} from 'lucide-react'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error('[Health Vault Error Boundary Caught]:', error)
  }, [error])

  return (
    <main className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col items-center justify-center p-6 text-center font-sans text-[#263633] dark:text-[#EEF4EF]">
      <div className="max-w-lg w-full space-y-6 bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 p-8 sm:p-10 rounded-2xl shadow-card-elevated">
        <div className="h-14 w-14 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            Recoverable System Alert
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[#123F3A] dark:text-[#EEF4EF]">
            Health View Interrupted
          </h2>
          <p className="text-xs text-[#697873] dark:text-[#8FA69F] leading-relaxed">
            An unexpected error occurred while loading this healthcare module. Your personal records and encrypted vault data remain secure.
          </p>
          {error?.message && (
            <div className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 text-left text-xs font-mono text-[#697873] dark:text-[#8FA69F] max-h-24 overflow-y-auto">
              {error.message}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#237C70] hover:bg-[#1b6258] active:scale-[0.98] text-white font-semibold py-3 px-4 shadow-md transition-all text-xs"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>

          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#E3EAE5] dark:border-white/10 hover:bg-[#EEF4EF] dark:hover:bg-[#193833] active:scale-[0.98] text-[#123F3A] dark:text-[#EEF4EF] font-semibold py-3 px-4 transition-all text-xs"
          >
            <Home className="h-4 w-4" />
            <span>Return to Dashboard</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
          <ShieldCheck className="h-4 w-4" />
          <span>Encrypted Vault Protection Active</span>
        </div>
      </div>
    </main>
  )
}
