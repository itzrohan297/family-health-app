import Link from 'next/link'
import {
  HeartPulse,
  Home,
  Users,
  FolderOpen,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col items-center justify-center p-6 text-center font-sans text-[#263633] dark:text-[#EEF4EF]">
      <div className="max-w-lg w-full space-y-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-12 rounded-3xl shadow-xl">
        <div className="h-16 w-16 rounded-2xl bg-gradient-to-tr from-[#123F3A] to-[#237C70] p-0.5 shadow-lg shadow-[#123F3A]/20 mx-auto flex items-center justify-center border border-[#DDF2E8]/40">
          <div className="h-full w-full bg-[#123F3A]/60 rounded-[14px] flex items-center justify-center">
            <HeartPulse className="h-8 w-8 text-[#DDF2E8]" />
          </div>
        </div>

        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] border border-[#237C70]/20">
            Error 404 • Resource Not Located
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Health View Not Found
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            The requested medical report, family profile, or navigation route does not exist or has been relocated to another section of your Health Sanctuary.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-3 px-4 shadow-md shadow-emerald-600/20 transition-all text-xs"
          >
            <Home className="h-4 w-4" />
            <span>Health Overview</span>
          </Link>

          <Link
            href="/dashboard/members"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold py-3 px-4 transition-all text-xs"
          >
            <Users className="h-4 w-4" />
            <span>Family Members</span>
          </Link>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center gap-4 text-xs text-slate-500">
          <Link href="/dashboard/documents" className="hover:text-emerald-600 transition-colors">
            Medical Reports
          </Link>
          <span>•</span>
          <Link href="/dashboard/emergency" className="hover:text-rose-600 transition-colors">
            Emergency QR
          </Link>
          <span>•</span>
          <Link href="/login" className="hover:text-emerald-600 transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    </main>
  )
}
