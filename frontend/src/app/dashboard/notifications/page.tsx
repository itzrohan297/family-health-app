'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Bell,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Loader2,
  RefreshCw,
  HeartPulse,
  Droplets,
  Calendar,
  Clock,
  Plus,
  Volume2,
  VolumeX,
  Check,
  ChevronRight,
  X,
  Activity,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { LogVitalModal } from '@/components/LogVitalModal'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import {
  CheckupReminder,
  getCheckupReminders,
  saveCheckupReminders,
  syncCheckupReminders,
  completeReminder,
  snoozeReminder,
  skipReminder,
  addCustomReminder,
} from '@/lib/services/reminders'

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
  const [userId, setUserId] = useState<string>('')
  const [members, setMembers] = useState<FamilyMember[]>([])
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'reminders' | 'alerts'>('reminders')
  const [reminderFilter, setReminderFilter] = useState<'all' | 'bp' | 'glucose' | 'completed'>('all')
  const [alertFilter, setAlertFilter] = useState<'all' | 'clinical' | 'security'>('all')

  // Checkups & Alerts state
  const [checkups, setCheckups] = useState<CheckupReminder[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Web Push / Browser notification status
  const [notificationPermission, setNotificationPermission] = useState<
    'default' | 'granted' | 'denied' | 'unsupported'
  >(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission
    }
    return 'default'
  })
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null)

  // Log Vital Modal State
  const [isLogVitalOpen, setIsLogVitalOpen] = useState(false)
  const [logVitalDefaultMemberId, setLogVitalDefaultMemberId] = useState<string>('')

  // Add Custom Reminder Modal State
  const [isAddReminderOpen, setIsAddReminderOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newMemberId, setNewMemberId] = useState('')
  const [newType, setNewType] = useState<'bp' | 'glucose' | 'appointment' | 'medicine'>('appointment')
  const [newDueDate, setNewDueDate] = useState('')
  const [newNotes, setNewNotes] = useState('')

  // Load user, family members, checkups, and notifications
  async function loadData() {
    setIsLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        if (process.env.NEXT_PUBLIC_SCREENSHOT_MODE === '1') {
          const { INITIAL_FAMILY_MEMBERS: mockMems } = await import('@/lib/mock-data')
          setMembers(mockMems)
          setUserEmail('rajesh.sharma@healthvault.org')
          setCheckups([
            {
              id: 'chk-1',
              memberId: 'mem-1',
              memberName: 'Rajesh Sharma',
              type: 'bp',
              title: 'Monthly Blood Pressure Checkup',
              dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
              frequency: 'monthly',
              status: 'PENDING',
              notes: 'Morning measurement before breakfast. Target < 130/80 mmHg.',
            },
            {
              id: 'chk-2',
              memberId: 'mem-1',
              memberName: 'Rajesh Sharma',
              type: 'glucose',
              title: 'Fasting Blood Glucose Test',
              dueDate: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
              frequency: 'monthly',
              status: 'PENDING',
              notes: 'Fasting 8-10 hours prior to test.',
            },
            {
              id: 'chk-3',
              memberId: 'mem-2',
              memberName: 'Priya Sharma',
              type: 'appointment',
              title: 'Annual Health Checkup & Lipid Profile',
              dueDate: new Date(Date.now() + 86400000 * 14).toISOString().split('T')[0],
              frequency: 'custom',
              status: 'PENDING',
              notes: 'Routine executive health checkup.',
            },
          ])
          setNotifications([
            {
              id: 'notif-1',
              title: 'Security Policy Active',
              message: 'Session verified with PostgreSQL Row-Level Security encryption.',
              type: 'security',
              timestamp: 'Just now',
              read: true,
            },
            {
              id: 'notif-2',
              title: 'New Blood Report Analyzed',
              message: 'Complete Metabolic Panel for Rajesh Sharma processed with 0 critical flags.',
              type: 'clinical',
              timestamp: '2 hours ago',
              read: false,
            },
          ])
          setIsLoading(false)
          return
        }
        setNotifications([])
        setCheckups([])
        setIsLoading(false)
        return
      }

      setUserEmail(user.email || null)
      setUserId(user.id)

      // 1. Fetch family members
      const famMembers = await fetchFamilyMembers()
      setMembers(famMembers)
      if (famMembers.length > 0) {
        setLogVitalDefaultMemberId(famMembers[0].id)
        setNewMemberId(famMembers[0].id)
      }

      // 2. Load or sync scheduled checkup reminders without duplicate creation
      const existingReminders = await getCheckupReminders(user.id)
      const synced = syncCheckupReminders(existingReminders, famMembers)
      await saveCheckupReminders(user.id, synced)
      setCheckups(synced)

      // 3. Load live vault notifications
      const realNotifs: NotificationItem[] = []

      // Account security item
      realNotifs.push({
        id: `sec-auth-${user.id.slice(0, 8)}`,
        title: 'Authenticated Session Active',
        message: `Signed in as ${user.email}. Private health vault is secured with Supabase Row-Level Security.`,
        type: 'security',
        timestamp: 'Active Now',
        read: true,
        actionUrl: '/dashboard/profile',
      })

      // Query recent reports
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
        console.warn('Could not query health_reports:', err)
      }

      // Query active medicines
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
        console.warn('Could not query medicines:', err)
      }

      // Query drug interactions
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
        console.warn('Could not query drug interactions:', err)
      }

      setNotifications(realNotifs)
    } catch (err) {
      console.error('Error loading notifications & reminders:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData().catch((err) => {
      if (isMounted) console.error('Initial loadData failed:', err)
    })
    return () => {
      isMounted = false
    }
  }, [])

  // Web Notification Handlers
  async function requestNotificationAccess() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatusMessage('Web notifications are not supported in this browser.')
      return
    }
    try {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)
      if (permission === 'granted') {
        setPushStatusMessage('Browser notifications enabled successfully!')
        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.register('/sw.js').catch((swErr) => {
            console.warn('[Service Worker Notice] SW registration notice:', swErr)
          })
        }
        new Notification('Family Health Sanctuary', {
          body: 'Checkup & medication alerts are active for your family.',
          icon: '/favicon.ico',
        })
      } else {
        setPushStatusMessage('Notifications were denied. In-app alerts remain 100% active.')
      }
    } catch (err) {
      console.error('Notification permission error:', err)
      setPushStatusMessage('Could not request notification access.')
    }
  }

  function sendTestNotification() {
    if (notificationPermission === 'granted') {
      new Notification('Family Health Checkup Reminder', {
        body: 'Monthly Blood Pressure check is due for your family member.',
        icon: '/favicon.ico',
      })
    }
  }

  // Reminder Actions
  async function handleCompleteReminder(reminderId: string) {
    if (!userId) return
    const updated = await completeReminder(userId, reminderId)
    setCheckups(updated)
  }

  async function handleSnoozeReminder(reminderId: string, days: number) {
    if (!userId) return
    const updated = await snoozeReminder(userId, reminderId, days)
    setCheckups(updated)
  }

  async function handleSkipReminder(reminderId: string) {
    if (!userId) return
    const updated = await skipReminder(userId, reminderId)
    setCheckups(updated)
  }

  async function handleAddCustomReminder(e: React.FormEvent) {
    e.preventDefault()
    if (!userId || !newTitle.trim()) return

    const memberName = members.find((m) => m.id === newMemberId)?.name || 'Family Member'
    const updated = await addCustomReminder(userId, {
      memberId: newMemberId,
      memberName,
      title: newTitle.trim(),
      type: newType,
      dueDate: newDueDate || new Date().toISOString().split('T')[0],
      frequency: 'custom',
      notes: newNotes.trim() || undefined,
    })
    setCheckups(updated)
    setIsAddReminderOpen(false)
    setNewTitle('')
    setNewNotes('')
  }

  // Filtering
  const filteredCheckups = checkups.filter((c) => {
    if (reminderFilter === 'all') return c.status !== 'COMPLETED'
    if (reminderFilter === 'completed') return c.status === 'COMPLETED'
    if (reminderFilter === 'bp') return c.type === 'bp' && c.status !== 'COMPLETED'
    if (reminderFilter === 'glucose') return c.type === 'glucose' && c.status !== 'COMPLETED'
    return true
  })

  const filteredAlerts = notifications.filter((n) => {
    if (alertFilter === 'all') return true
    return n.type === alertFilter
  })

  return (
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-[#F5F5F7] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 pb-28 lg:pb-12 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#64666A] dark:text-[#868685]">
          <Link href="/dashboard" className="hover:text-[#006241] transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Sanctuary Overview</span>
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#1D1D1F] dark:text-white">Reminders &amp; Notification Center</span>
        </div>

        {/* Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1D1D1F] dark:text-white">
              Reminders &amp; Alerts Center
            </h1>
            <p className="text-xs sm:text-sm text-[#64666A] dark:text-[#868685]">
              Scheduled monthly checkups, blood pressure &amp; glucose monitoring, and clinical health vault notifications.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={isLoading}
              className="rounded-xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] px-3 py-1.5 text-xs font-semibold text-[#64666A] hover:text-[#1D1D1F] dark:hover:text-white transition-colors shadow-sm inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAddReminderOpen(true)}
              className="rounded-xl bg-[#006241] hover:bg-[#123F3A] text-white px-3.5 py-1.5 text-xs font-semibold transition-colors shadow-sm inline-flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-[#9FE870]" />
              <span>Add Checkup</span>
            </button>
          </div>
        </div>

        {/* Web Push Notification Banner */}
        <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] flex items-center justify-center shrink-0">
              {notificationPermission === 'granted' ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                Browser Push Notifications: {notificationPermission === 'granted' ? 'Enabled ✅' : 'In-App Mode'}
              </p>
              <p className="text-[11px] text-[#64666A] dark:text-[#868685]">
                {notificationPermission === 'granted'
                  ? 'You will receive native desktop/mobile alerts when checkups or doses are due.'
                  : 'Enable browser notifications for audio/pop-up alerts on scheduled checkup dates.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {notificationPermission !== 'granted' && (
              <button
                type="button"
                onClick={requestNotificationAccess}
                className="px-3 py-1.5 text-xs font-bold rounded-xl bg-[#006241] hover:bg-[#123F3A] active:scale-95 text-white shadow-sm transition-colors shrink-0 cursor-pointer"
              >
                Enable Notifications
              </button>
            )}
            {notificationPermission === 'granted' && (
              <button
                type="button"
                onClick={sendTestNotification}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white hover:bg-[#E3FAF2] transition-colors shrink-0 active:scale-95 cursor-pointer"
              >
                Test Alert
              </button>
            )}
          </div>
        </div>
        {pushStatusMessage && (
          <p className="text-xs text-[#006241] dark:text-[#9FE870] font-medium px-1">
            {pushStatusMessage}
          </p>
        )}

        {/* Primary Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-[#E1DCD3] dark:border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('reminders')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95 ${
              activeTab === 'reminders'
                ? 'bg-[#006241] text-white shadow-sm'
                : 'text-[#64666A] hover:bg-[#E3FAF2] hover:text-[#006241]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Scheduled Checkups ({checkups.filter((c) => c.status !== 'COMPLETED').length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('alerts')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all inline-flex items-center gap-2 cursor-pointer active:scale-95 ${
              activeTab === 'alerts'
                ? 'bg-[#006241] text-white shadow-sm'
                : 'text-[#64666A] hover:bg-[#E3FAF2] hover:text-[#006241]'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            <span>Vault Alerts ({notifications.length})</span>
          </button>
        </div>

        {/* TAB 1: SCHEDULED CHECKUPS & REMINDERS */}
        {activeTab === 'reminders' && (
          <div className="space-y-4">
            {/* Filter pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
              {(
                [
                  { key: 'all', label: 'All Pending' },
                  { key: 'bp', label: 'Blood Pressure' },
                  { key: 'glucose', label: 'Blood Glucose' },
                  { key: 'completed', label: 'Completed' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setReminderFilter(f.key)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition-all cursor-pointer active:scale-95 ${
                    reminderFilter === f.key
                      ? 'bg-[#006241] text-white font-bold shadow-sm'
                      : 'text-[#64666A] hover:bg-[#E3FAF2] hover:text-[#006241]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Checkups List */}
            {isLoading ? (
              <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-12 text-center shadow-sm space-y-3">
                <Loader2 className="h-6 w-6 text-[#006241] animate-spin mx-auto" />
                <p className="text-xs text-[#64666A] dark:text-[#868685]">Loading scheduled health checkups...</p>
              </div>
            ) : filteredCheckups.length === 0 ? (
              <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-12 text-center shadow-sm space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                  {reminderFilter === 'completed' ? 'No Completed Checkups Yet' : 'All Checkups Completed!'}
                </h3>
                <p className="text-xs text-[#64666A] dark:text-[#868685]">
                  {reminderFilter === 'completed'
                    ? 'Checkups marked as completed will be archived here for your health records.'
                    : 'You are completely caught up with all routine family healthcare screenings.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCheckups.map((item) => {
                  const isBp = item.type === 'bp'
                  const isGlucose = item.type === 'glucose'
                  const isCompleted = item.status === 'COMPLETED'
                  const isSnoozed = item.status === 'SNOOZED'

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                        isCompleted
                          ? 'border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#16332E]/60 opacity-80'
                          : isSnoozed
                          ? 'border-yellow-200 dark:border-yellow-900/40 bg-yellow-50/40 dark:bg-yellow-950/20'
                          : 'border-[#E1DCD3] bg-white dark:bg-[#16332E] ring-1 ring-[#006241]/10'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isBp
                              ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40'
                              : isGlucose
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40'
                              : 'bg-[#E3FAF2] text-[#006241] dark:bg-[#123F3A]'
                          }`}
                        >
                          {isBp ? (
                            <HeartPulse className="h-5 w-5" />
                          ) : isGlucose ? (
                            <Droplets className="h-5 w-5" />
                          ) : (
                            <Activity className="h-5 w-5" />
                          )}
                        </div>

                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">
                              {item.title}
                            </h3>
                            {isCompleted && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                <Check className="w-3 h-3" /> Done
                              </span>
                            )}
                            {isSnoozed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#FFF7D6] text-[#B86700] dark:bg-yellow-950/60 dark:text-yellow-300">
                                <Clock className="w-3 h-3" /> Snoozed to {item.snoozedUntil}
                              </span>
                            )}
                            {!isCompleted && !isSnoozed && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#E3FAF2] text-[#006241] dark:bg-[#123F3A] dark:text-[#9FE870]">
                                Due Routine
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#64666A] dark:text-[#868685]">
                            Member: <strong>{item.memberName}</strong> • Target Date: {item.dueDate}
                          </p>
                          {item.notes && (
                            <p className="text-[11px] text-[#64666A] dark:text-[#868685] pt-0.5">
                              {item.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 pt-2 sm:pt-0">
                        {/* Quick Log Vital button */}
                        {!isCompleted && (isBp || isGlucose) && (
                          <button
                            type="button"
                            onClick={() => {
                              setLogVitalDefaultMemberId(item.memberId)
                              setIsLogVitalOpen(true)
                            }}
                            className="px-3 py-1.5 text-xs font-bold rounded-xl bg-[#006241] hover:bg-[#123F3A] active:scale-95 text-white shadow-sm transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Log Now</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}

                        {!isCompleted ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCompleteReminder(item.id)}
                              className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors inline-flex items-center gap-1 active:scale-95 cursor-pointer"
                              title="Mark as completed"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Completed</span>
                            </button>

                            {/* Snooze (+1d, +3d, +7d) */}
                            <div className="inline-flex rounded-xl border border-[#E3EAE5] dark:border-white/10 overflow-hidden text-xs">
                              <button
                                type="button"
                                onClick={() => handleSnoozeReminder(item.id, 1)}
                                className="px-2 py-1 text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-white/5 transition-colors border-r border-[#E3EAE5] dark:border-white/10"
                                title="Snooze for 1 day"
                              >
                                +1d
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSnoozeReminder(item.id, 3)}
                                className="px-2 py-1 text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-white/5 transition-colors border-r border-[#E3EAE5] dark:border-white/10"
                                title="Snooze for 3 days"
                              >
                                +3d
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSnoozeReminder(item.id, 7)}
                                className="px-2 py-1 text-[#697873] dark:text-[#8FA69F] hover:bg-[#EEF4EF] dark:hover:bg-white/5 transition-colors"
                                title="Snooze for 7 days"
                              >
                                +7d
                              </button>
                            </div>

                            {/* Skip */}
                            <button
                              type="button"
                              onClick={() => handleSkipReminder(item.id)}
                              className="px-2 py-1.5 text-xs font-medium rounded-xl text-[#697873] hover:text-rose-600 transition-colors"
                              title="Skip for this cycle"
                            >
                              Skip
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-[#697873] italic">
                            Archived
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: VAULT NOTIFICATIONS & ALERTS */}
        {activeTab === 'alerts' && (
          <div className="space-y-4">
            {/* Filter Pills */}
            <div className="flex items-center gap-2">
              {(['all', 'clinical', 'security'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAlertFilter(key)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold capitalize transition-all cursor-pointer active:scale-95 ${
                    alertFilter === key
                      ? 'bg-[#006241] text-white font-bold shadow-sm'
                      : 'text-[#64666A] hover:bg-[#E3FAF2] hover:text-[#006241]'
                  }`}
                >
                  {key === 'all' ? 'All Alerts' : key}
                </button>
              ))}
            </div>

            {/* Notifications List */}
            {isLoading ? (
              <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-12 text-center shadow-sm space-y-3">
                <Loader2 className="h-6 w-6 text-[#006241] animate-spin mx-auto" />
                <p className="text-xs text-[#64666A] dark:text-[#868685]">Checking health vault for updates...</p>
              </div>
            ) : filteredAlerts.length === 0 ? (
              <div className="rounded-2xl border border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E] p-12 text-center shadow-sm space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-[#E3FAF2] dark:bg-[#123F3A] text-[#006241] dark:text-[#9FE870] flex items-center justify-center mx-auto">
                  <Bell className="h-6 w-6" />
                </div>
                <h3 className="text-sm font-bold text-[#1D1D1F] dark:text-white">No Alerts Found</h3>
                <p className="text-xs text-[#64666A] dark:text-[#868685]">You are fully caught up with all family health updates.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAlerts.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 transition-all shadow-sm flex items-start gap-3.5 ${
                      item.read
                        ? 'border-[#E1DCD3] dark:border-white/10 bg-white dark:bg-[#16332E]'
                        : 'border-[#006241]/30 bg-[#F6F5F4] dark:bg-[#16332E] ring-1 ring-[#006241]/20'
                    }`}
                  >
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.type === 'security'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40'
                          : item.type === 'clinical'
                          ? 'bg-[#E3FAF2] text-[#006241] dark:bg-[#123F3A]'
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
                        <h3 className="text-xs sm:text-sm font-bold text-[#1D1D1F] dark:text-white truncate">
                          {item.title}
                        </h3>
                        <span className="text-[10px] text-[#64666A] dark:text-[#868685] shrink-0">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-[#64666A] dark:text-[#868685] leading-relaxed">
                        {item.message}
                      </p>
                      {item.actionUrl && (
                        <Link
                          href={item.actionUrl}
                          className="inline-block text-[11px] font-bold text-[#006241] hover:text-[#123F3A] transition-colors pt-1"
                        >
                          View Details &rarr;
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Log Vital Modal (Allows 1-click recording when clicking "Log Now" on reminders) */}
      <LogVitalModal
        isOpen={isLogVitalOpen}
        onClose={() => setIsLogVitalOpen(false)}
        members={members}
        defaultMemberId={logVitalDefaultMemberId}
        onVitalLogged={() => {
          setIsLogVitalOpen(false)
          loadData()
        }}
      />

      {/* Add Custom Checkup Modal */}
      {isAddReminderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#16332E] rounded-2xl border border-[#E1DCD3] dark:border-white/10 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E1DCD3] dark:border-white/10 pb-3">
              <h3 className="text-base font-bold text-[#1D1D1F] dark:text-white">
                Add Scheduled Checkup or Reminder
              </h3>
              <button
                type="button"
                onClick={() => setIsAddReminderOpen(false)}
                className="p-1.5 rounded-full text-[#64666A] hover:bg-[#F6F5F4] dark:hover:bg-white/5 active:scale-95 transition-transform cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomReminder} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-[#1D1D1F] dark:text-white block mb-1">
                  Checkup Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Eye Screening, HbA1c Lab Test"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg text-xs border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white outline-none focus:ring-2 focus:ring-[#006241]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1D1D1F] dark:text-white block mb-1">
                  Family Member
                </label>
                <select
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg text-xs border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white outline-none focus:ring-2 focus:ring-[#006241]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.relationship})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#1D1D1F] dark:text-white block mb-1">
                    Checkup Type
                  </label>
                  <select
                    value={newType}
                    onChange={(e) =>
                      setNewType(e.target.value as 'bp' | 'glucose' | 'appointment' | 'medicine')
                    }
                    className="w-full px-3 py-2 rounded-lg text-xs border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white outline-none focus:ring-2 focus:ring-[#006241]"
                  >
                    <option value="bp">Blood Pressure</option>
                    <option value="glucose">Blood Glucose</option>
                    <option value="appointment">Doctor Appointment</option>
                    <option value="medicine">Medication Check</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#1D1D1F] dark:text-white block mb-1">
                    Target Due Date
                  </label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-xs border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white outline-none focus:ring-2 focus:ring-[#006241]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#1D1D1F] dark:text-white block mb-1">
                  Clinical Notes / Instructions
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Fasting required for 10 hours before test"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg text-xs border border-[#E1DCD3] dark:border-white/10 bg-[#F6F5F4] dark:bg-[#0F2420] text-[#1D1D1F] dark:text-white outline-none focus:ring-2 focus:ring-[#006241]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E1DCD3] dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddReminderOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-[#64666A] hover:bg-[#F6F5F4] active:scale-95 transition-transform cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full text-xs font-bold bg-[#006241] hover:bg-[#123F3A] active:scale-95 text-white shadow-sm transition-transform cursor-pointer"
                >
                  Save Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
