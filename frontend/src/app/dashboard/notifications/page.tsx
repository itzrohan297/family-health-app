'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Bell,
  ArrowLeft,
  ShieldCheck,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Filter,
  Sparkles,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'

interface NotificationItem {
  id: string
  title: string
  message: string
  type: 'security' | 'clinical' | 'system'
  timestamp: string
  read: boolean
  actionUrl?: string
}

export default function NotificationsPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'clinical' | 'security'>('all')

  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'notif-1',
      title: 'Private Health Vault Active',
      message: 'AES-256 encryption and Supabase Row-Level Security guard all family health records.',
      type: 'security',
      timestamp: 'Today, 10:30 AM',
      read: false,
      actionUrl: '/dashboard/settings',
    },
    {
      id: 'notif-2',
      title: 'Clinical OCR Pipeline Online',
      message: 'Local Ollama & Vision models ready for high-fidelity medical entity extraction.',
      type: 'clinical',
      timestamp: 'Today, 09:15 AM',
      read: false,
      actionUrl: '/dashboard/assistant',
    },
    {
      id: 'notif-3',
      title: 'Authenticated Session Verified',
      message: 'Secure session persistence active with automatic token refresh.',
      type: 'system',
      timestamp: 'Yesterday',
      read: true,
      actionUrl: '/dashboard/profile',
    },
  ])

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
      }
    }
    loadUser()
  }, [])

  const filtered = notifications.filter((n) => {
    if (filter === 'all') return true
    return n.type === filter
  })

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const clearAll = () => {
    setNotifications([])
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#697873] dark:text-[#8FA69F]">
          <Link href="/dashboard" className="hover:text-[#237C70] transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Sanctuary Overview</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF]">Notifications Center</span>
        </div>

        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#123F3A] dark:text-[#EEF4EF]">
              Notifications &amp; Alerts
            </h1>
            <p className="text-xs sm:text-sm text-[#697873] dark:text-[#8FA69F]">
              Review automated clinical document alerts, vault security updates, and family health events.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={markAllRead}
              className="rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-1.5 text-xs font-semibold text-[#697873] hover:text-[#123F3A] transition-colors shadow-sm"
            >
              Mark all read
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors shadow-sm"
            >
              Clear all
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 border-b border-[#E3EAE5] dark:border-white/10 pb-3">
          {(['all', 'clinical', 'security'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-all ${
                filter === key
                  ? 'bg-[#DDF2E8] dark:bg-[#193833] text-[#123F3A] dark:text-[#DDF2E8] font-bold shadow-sm border border-[#237C70]/30'
                  : 'text-[#697873] hover:bg-[#EEF4EF] hover:text-[#123F3A]'
              }`}
            >
              {key === 'all' ? 'All Alerts' : key}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center shadow-sm space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-[#EEF4EF] dark:bg-[#16332E] text-[#237C70] flex items-center justify-center mx-auto">
              <Bell className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">No Notifications Found</h3>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F]">You are fully caught up with all family health updates.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition-all shadow-sm flex items-start gap-3.5 ${
                  item.read
                    ? 'border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825]'
                    : 'border-[#237C70]/30 bg-[#FAF9F6] dark:bg-[#122825] ring-1 ring-[#237C70]/20'
                }`}
              >
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                    item.type === 'security'
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40'
                      : item.type === 'clinical'
                      ? 'bg-[#DDF2E8] text-[#237C70] dark:bg-[#193833]'
                      : 'bg-blue-50 text-blue-600 dark:bg-blue-950/40'
                  }`}
                >
                  {item.type === 'security' ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : item.type === 'clinical' ? (
                    <Sparkles className="h-5 w-5" />
                  ) : (
                    <Bell className="h-5 w-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF] truncate">
                      {item.title}
                    </h3>
                    <span className="text-[10px] text-[#697873] dark:text-[#8FA69F] shrink-0">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F] leading-relaxed">
                    {item.message}
                  </p>
                  {item.actionUrl && (
                    <Link
                      href={item.actionUrl}
                      className="inline-block text-[11px] font-bold text-[#237C70] hover:text-[#123F3A] transition-colors pt-1"
                    >
                      View Details &rarr;
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
