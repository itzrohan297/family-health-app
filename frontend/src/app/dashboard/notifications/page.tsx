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
  Filter,
  Sparkles,
  Pill,
  Loader2,
  RefreshCw,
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
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  async function loadRealNotifications() {
    setIsLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        setNotifications([])
        setIsLoading(false)
        return
      }

      setUserEmail(user.email || null)

      const realNotifs: NotificationItem[] = []

      // 1. Account security verification notification
      realNotifs.push({
        id: `sec-auth-${user.id.slice(0, 8)}`,
        title: 'Authenticated Session Active',
        message: `Signed in as ${user.email}. Private health vault is secured with Supabase Row-Level Security.`,
        type: 'security',
        timestamp: 'Active Now',
        read: true,
        actionUrl: '/dashboard/profile',
      })

      // 2. Query recent health reports
      try {
        const { data: reports } = await supabase
          .from('health_reports')
          .select('id, file_name, report_title, processing_status, ocr_status, created_at')
          .order('created_at', { ascending: false })
          .limit(5)

        if (reports && reports.length > 0) {
          reports.forEach((rep) => {
            const dateStr = rep.created_at ? new Date(rep.created_at).toLocaleDateString() : 'Recent'
            const title = rep.report_title || rep.file_name || 'Medical Document'

            if (rep.processing_status === 'processing' || rep.ocr_status === 'pending') {
              realNotifs.push({
                id: `rep-proc-${rep.id}`,
                title: 'Document Analysis In Progress',
                message: `"${title}" has been uploaded and queued for clinical OCR and lab extraction.`,
                type: 'clinical',
                timestamp: dateStr,
                read: false,
                actionUrl: `/dashboard/documents`,
              })
            } else {
              realNotifs.push({
                id: `rep-done-${rep.id}`,
                title: 'Medical Report Available',
                message: `"${title}" is securely encrypted in your vault and available for review.`,
                type: 'clinical',
                timestamp: dateStr,
                read: true,
                actionUrl: `/dashboard/documents`,
              })
            }
          })
        }
      } catch (err) {
        console.warn('Could not query health_reports for notifications:', err)
      }

      // 3. Query active medicines
      try {
        const { data: meds } = await supabase
          .from('current_medicines')
          .select('id, medicine_name, dosage, is_active, created_at')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(4)

        if (meds && meds.length > 0) {
          meds.forEach((m) => {
            const dateStr = m.created_at ? new Date(m.created_at).toLocaleDateString() : 'Active'
            realNotifs.push({
              id: `med-${m.id}`,
              title: `Active Medication: ${m.medicine_name}`,
              message: `Dosage: ${m.dosage || 'Standard'}. Scheduled in your family medicine list.`,
              type: 'clinical',
              timestamp: dateStr,
              read: true,
              actionUrl: `/dashboard/medicines`,
            })
          })
        }
      } catch (err) {
        console.warn('Could not query current_medicines for notifications:', err)
      }

      // 4. Query drug interaction checks
      try {
        const { data: interactions } = await supabase
          .from('drug_interaction_checks')
          .select('id, medicine_a_name, medicine_b_name, interaction_found, checked_at')
          .eq('interaction_found', true)
          .limit(3)

        if (interactions && interactions.length > 0) {
          interactions.forEach((item) => {
            const dateStr = item.checked_at ? new Date(item.checked_at).toLocaleDateString() : 'Recent'
            realNotifs.push({
              id: `drug-warn-${item.id}`,
              title: 'Clinical Drug Interaction Detected',
              message: `Interaction recorded between ${item.medicine_a_name} and ${item.medicine_b_name}. Review safety evidence with your physician.`,
              type: 'clinical',
              timestamp: dateStr,
              read: false,
              actionUrl: `/dashboard/medicines`,
            })
          })
        }
      } catch (err) {
        console.warn('Could not query drug_interaction_checks for notifications:', err)
      }

      setNotifications(realNotifs)
    } catch (err) {
      console.error('Error loading notifications:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadRealNotifications()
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
              Review live clinical document status, medication reminders, and health vault security events.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadRealNotifications}
              disabled={isLoading}
              className="rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-3 py-1.5 text-xs font-semibold text-[#697873] hover:text-[#123F3A] transition-colors shadow-sm inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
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
        {isLoading ? (
          <div className="rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-12 text-center shadow-sm space-y-3">
            <Loader2 className="h-6 w-6 text-[#237C70] animate-spin mx-auto" />
            <p className="text-xs text-[#697873] dark:text-[#8FA69F]">Checking health vault for updates...</p>
          </div>
        ) : filtered.length === 0 ? (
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
