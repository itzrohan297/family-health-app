'use client'

import React, { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import {
  MessageSquare,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Send,
  Unlink,
  RefreshCw,
  Phone,
  KeyRound,
  ExternalLink,
  Info,
  Clock,
  Sparkles,
  Bell,
  Check,
  Copy,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertCircle,
  HelpCircle,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import {
  fetchWhatsAppMetaStatus,
  requestWhatsAppLink,
  verifyWhatsAppCode,
  sendTestWhatsAppAlert,
  disconnectWhatsApp,
  fetchWhatsAppLogs,
  updateWhatsAppPreferences,
  WhatsAppMetaStatus,
  WhatsAppMessageLog,
  WhatsAppPreferences,
} from '@/lib/services/whatsapp'

const COUNTRY_CODES = [
  { code: '+91', country: 'India (IN)', flag: '🇮🇳' },
  { code: '+1', country: 'USA / Canada', flag: '🇺🇸' },
  { code: '+44', country: 'United Kingdom', flag: '🇬🇧' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
]

export default function WhatsAppIntegrationPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [metaStatus, setMetaStatus] = useState<WhatsAppMetaStatus | null>(null)
  const [logs, setLogs] = useState<WhatsAppMessageLog[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshingLogs, setRefreshingLogs] = useState(false)

  // Preferences
  const [prefs, setPrefs] = useState<WhatsAppPreferences>({
    medication_reminders_enabled: true,
    emergency_alerts_enabled: true,
  })
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Linking form state
  const [selectedCountry, setSelectedCountry] = useState('+91')
  const [phoneNumberInput, setPhoneNumberInput] = useState('')
  const [verificationCodeInput, setVerificationCodeInput] = useState('')
  const [awaitingVerification, setAwaitingVerification] = useState(false)
  const [, setVerificationExpiry] = useState<string | null>(null)

  // Action states
  const [submittingLink, setSubmittingLink] = useState(false)
  const [submittingVerify, setSubmittingVerify] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  // UI state
  const [showSetupGuide, setShowSetupGuide] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Feedback notifications
  const [successBanner, setSuccessBanner] = useState<string | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setErrorBanner(null)
    try {
      const [status, messageLogs] = await Promise.all([
        fetchWhatsAppMetaStatus(),
        fetchWhatsAppLogs().catch(() => []),
      ])
      setMetaStatus(status)
      setLogs(messageLogs)
      if (status.preferences) {
        setPrefs(status.preferences)
      }
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not reach server')
    } finally {
      setLoading(false)
    }
  }, [])

  const reloadLogs = async () => {
    setRefreshingLogs(true)
    try {
      const freshLogs = await fetchWhatsAppLogs()
      setLogs(freshLogs)
    } catch {
      // silent catch
    } finally {
      setRefreshingLogs(false)
    }
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserEmail(user.email || null)
      }
    })
    loadData()
  }, [loadData])

  // Full E.164 phone number compute
  const cleanDigits = phoneNumberInput.replace(/\D/g, '')
  const fullE164Number = `${selectedCountry}${cleanDigits}`
  const isValidPhoneNumber = cleanDigits.length >= 7 && cleanDigits.length <= 12

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 2000)
  }

  const handleTogglePref = async (key: 'medication_reminders_enabled' | 'emergency_alerts_enabled') => {
    const updated = { ...prefs, [key]: !prefs[key] }
    setPrefs(updated)
    setSavingPrefs(true)
    try {
      await updateWhatsAppPreferences(updated)
      setSuccessBanner('Notification preferences saved.')
      setTimeout(() => setSuccessBanner(null), 3000)
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to update preferences.')
      setPrefs(prefs) // revert
    } finally {
      setSavingPrefs(false)
    }
  }

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValidPhoneNumber) {
      setErrorBanner('Please enter a valid phone number (7 to 12 digits).')
      return
    }

    setSubmittingLink(true)
    setErrorBanner(null)
    setSuccessBanner(null)

    try {
      const res = await requestWhatsAppLink(fullE164Number)
      setAwaitingVerification(true)
      setVerificationExpiry(res.expires_at)
      setSuccessBanner(res.message || `Verification code dispatched to ${fullE164Number} via WhatsApp.`)
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to request verification code.')
    } finally {
      setSubmittingLink(false)
    }
  }

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCode = verificationCodeInput.trim()
    if (cleanCode.length !== 6) {
      setErrorBanner('Please enter the 6-digit code received on WhatsApp.')
      return
    }

    setSubmittingVerify(true)
    setErrorBanner(null)
    setSuccessBanner(null)

    try {
      const res = await verifyWhatsAppCode(cleanCode)
      setSuccessBanner(res.message || 'WhatsApp successfully verified and linked!')
      setAwaitingVerification(false)
      setVerificationCodeInput('')
      setPhoneNumberInput('')
      await loadData()
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Verification failed. Please check the code.')
    } finally {
      setSubmittingVerify(false)
    }
  }

  const handleSendTestAlert = async () => {
    setSendingTest(true)
    setErrorBanner(null)
    setSuccessBanner(null)

    try {
      const res = await sendTestWhatsAppAlert()
      setSuccessBanner(
        `Test alert dispatched to Meta Cloud API! ID: ${res.message_id || 'Accepted'}. Delivery status will update via webhook.`
      )
      await reloadLogs()
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to send test alert.')
    } finally {
      setSendingTest(false)
    }
  }

  const handleDisconnect = async () => {
    if (!confirm('Are you sure you want to unlink your WhatsApp account? You will stop receiving automated dose alerts.')) {
      return
    }

    setDisconnecting(true)
    setErrorBanner(null)
    setSuccessBanner(null)

    try {
      await disconnectWhatsApp()
      setSuccessBanner('WhatsApp has been unlinked from your account.')
      setAwaitingVerification(false)
      await loadData()
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to unlink WhatsApp.')
    } finally {
      setDisconnecting(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'read':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            <Check className="w-3 h-3 text-indigo-500 stroke-[3]" /> Read
          </span>
        )
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Delivered
          </span>
        )
      case 'sent':
      case 'dispatched':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20">
            <Clock className="w-3 h-3 text-blue-500" /> Dispatched to Meta
          </span>
        )
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/20">
            <AlertCircle className="w-3 h-3 text-red-500" /> Failed
          </span>
        )
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
            {status}
          </span>
        )
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#09090b] text-[#1D1D1F] dark:text-[#fafafa] flex flex-col font-sans transition-colors duration-200">
      <DashboardHeader userEmail={userEmail} />

      {/* Navigation Subheader */}
      <div className="border-b border-black/[0.06] dark:border-white/[0.08] bg-white/70 dark:bg-[#0f0f12]/80 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-1.5 font-medium text-[#7A7A7A] hover:text-[#0066CC] dark:text-[#a1a1aa] dark:hover:text-[#5b8cff] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Settings</span>
            </Link>
            <span className="text-black/20 dark:text-white/20">•</span>
            <span className="font-semibold text-[#0066CC] dark:text-[#5b8cff] flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Official WhatsApp Cloud API
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSetupGuide(!showSetupGuide)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-black/40 text-[11px] font-semibold text-[#1D1D1F] dark:text-[#fafafa] hover:border-[#0066CC] transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#5b8cff]" />
              <span>{showSetupGuide ? 'Hide Meta Guide' : 'Meta Setup Guide'}</span>
              {showSetupGuide ? <ChevronUp className="w-3 h-3 ml-0.5" /> : <ChevronDown className="w-3 h-3 ml-0.5" />}
            </button>

            <button
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-black/40 text-[11px] font-medium text-[#7A7A7A] dark:text-[#a1a1aa] hover:text-[#1D1D1F] dark:hover:text-white transition-colors"
              title="Refresh connection status"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12 space-y-6">
        {/* Banner Feedback */}
        {successBanner && (
          <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-emerald-900 dark:text-emerald-200 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{successBanner}</div>
          </div>
        )}

        {errorBanner && (
          <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-red-900 dark:text-red-200 text-sm animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 font-medium">{errorBanner}</div>
          </div>
        )}

        {/* Hero Section */}
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0f0f12] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Production Meta Cloud API Integration</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#fafafa]">
                WhatsApp Health Alerts & Reminders
              </h1>
              <p className="text-sm text-[#7A7A7A] dark:text-[#a1a1aa] max-w-xl leading-relaxed">
                Connect your personal WhatsApp to receive automated medication dosage alerts, acute emergency broadcasts, and checkup notifications directly from your Family Health Sanctuary.
              </p>
            </div>

            {/* Cloud API Server Status Pill */}
            <div className="sm:text-right shrink-0">
              <div className="text-xs uppercase tracking-wider font-semibold text-[#7A7A7A] dark:text-[#71717a] mb-1">
                Server Gateway Status
              </div>
              {loading ? (
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.05] text-xs font-medium">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  Checking Gateway...
                </div>
              ) : metaStatus?.configured && metaStatus?.connected ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Meta Cloud Gateway Active
                </div>
              ) : metaStatus?.configured ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Credential Mismatch
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-neutral-400" />
                  Gateway Not Configured
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step-by-Step Meta Developer Setup Guide Card */}
        {showSetupGuide && (
          <div className="rounded-2xl border border-[#0066CC]/20 bg-[#0066CC]/[0.03] dark:bg-[#0066CC]/[0.08] p-6 space-y-4 text-xs animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-[#0066CC] dark:text-[#5b8cff]">
                <FileText className="w-4 h-4" />
                <span>Meta WhatsApp Cloud API Setup Guide (Free Tier / ₹0 Cost)</span>
              </div>
              <a
                href="https://developers.facebook.com/apps"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#0066CC] dark:text-[#5b8cff] hover:underline"
              >
                <span>Open Meta Developers</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <ol className="space-y-3 text-[#1D1D1F] dark:text-[#fafafa] list-decimal list-inside leading-relaxed">
              <li>
                <strong>Register on Meta Developers:</strong> Go to <a href="https://developers.facebook.com" target="_blank" rel="noreferrer" className="text-[#0066CC] underline">developers.facebook.com</a> and sign in with your Facebook account.
              </li>
              <li>
                <strong>Create an App:</strong> Click <em>Create App</em> &gt; Choose <em>Other</em> &gt; Next &gt; Select <em>Business</em> &gt; Name it <em>Family Health Sanctuary</em>.
              </li>
              <li>
                <strong>Add WhatsApp:</strong> On the App Dashboard, find <em>WhatsApp</em> and click <em>Set up</em>.
              </li>
              <li>
                <strong>Obtain Credentials (API Setup):</strong>
                <ul className="list-disc list-inside ml-4 mt-1 space-y-1 text-[#7A7A7A] dark:text-[#a1a1aa]">
                  <li>Copy <strong>Temporary Access Token</strong> (or create a permanent System User Token) &rarr; <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]">WHATSAPP_ACCESS_TOKEN</code></li>
                  <li>Copy <strong>Phone number ID</strong> &rarr; <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]">WHATSAPP_PHONE_NUMBER_ID</code></li>
                  <li>Set a secret verification string &rarr; <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]">WHATSAPP_VERIFY_TOKEN</code></li>
                  <li>Copy <strong>App Secret</strong> from App Settings &gt; Basic &rarr; <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[11px]">META_APP_SECRET</code></li>
                </ul>
              </li>
              <li>
                <strong>Add Your Recipient Number:</strong> In the <em>To</em> dropdown, click <em>Manage phone number list</em>, add your personal WhatsApp number, and enter the 6-digit SMS verification code.
              </li>
              <li>
                <strong>Configure Webhooks:</strong> In WhatsApp &gt; Configuration &gt; Webhook:
                <div className="bg-black/5 dark:bg-black/40 p-2.5 rounded-lg font-mono text-[11px] mt-1.5 space-y-1">
                  <div>Callback URL: <strong>https://family-health-app-ashen.vercel.app/api/whatsapp/webhook</strong></div>
                  <div>Verify Token: <strong>&lt;Your WHATSAPP_VERIFY_TOKEN&gt;</strong></div>
                  <div>Webhook fields: Subscribe to <strong>messages</strong></div>
                </div>
              </li>
            </ol>
          </div>
        )}

        {/* Server Environment Variable Status & Diagnostics */}
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0f0f12] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#0066CC] dark:text-[#5b8cff]" />
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#fafafa]">
                Environment Variables &amp; Health Diagnostics
              </h2>
            </div>
            <span className="text-[11px] font-mono text-[#7A7A7A] dark:text-[#71717a]">
              API Version: {metaStatus?.api_version || 'v21.0'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              {
                name: 'WHATSAPP_ACCESS_TOKEN',
                desc: 'Meta Graph API User/System Token',
                missing: metaStatus?.missing_env_vars?.includes('WHATSAPP_ACCESS_TOKEN'),
              },
              {
                name: 'WHATSAPP_PHONE_NUMBER_ID',
                desc: 'Meta Business Cloud Phone Number ID',
                missing: metaStatus?.missing_env_vars?.includes('WHATSAPP_PHONE_NUMBER_ID'),
              },
              {
                name: 'WHATSAPP_VERIFY_TOKEN',
                desc: 'Webhook Challenge Verification Secret',
                missing: metaStatus?.missing_env_vars?.includes('WHATSAPP_VERIFY_TOKEN'),
              },
              {
                name: 'META_APP_SECRET',
                desc: 'SHA-256 HMAC Webhook Payload Signature',
                missing: metaStatus?.missing_env_vars?.includes('META_APP_SECRET'),
              },
            ].map((v) => (
              <div
                key={v.name}
                className="flex items-center justify-between p-3 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.01] dark:bg-white/[0.01]"
              >
                <div className="space-y-0.5">
                  <div className="font-mono font-semibold text-[11px] text-[#1D1D1F] dark:text-[#fafafa] flex items-center gap-1.5">
                    <span>{v.name}</span>
                    <button
                      onClick={() => handleCopy(v.name, v.name)}
                      className="text-[#7A7A7A] hover:text-[#1D1D1F] dark:hover:text-white"
                      title="Copy variable name"
                    >
                      {copiedKey === v.name ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                  <div className="text-[10px] text-[#7A7A7A] dark:text-[#71717a]">{v.desc}</div>
                </div>

                <div>
                  {v.missing ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                      Missing
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                      Configured
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {metaStatus?.error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-900 dark:text-red-200 text-xs font-mono">
              Provider Message: {metaStatus.error}
            </div>
          )}
        </div>

        {/* User Account Linking Status Card */}
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0f0f12] p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#0066CC]/10 text-[#0066CC] dark:text-[#5b8cff]">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1D1D1F] dark:text-[#fafafa]">
                  Your Linked WhatsApp Number
                </h2>
                <p className="text-xs text-[#7A7A7A] dark:text-[#a1a1aa]">
                  Strictly linked to your authenticated Family Health vault.
                </p>
              </div>
            </div>

            {metaStatus?.user_linked && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Linked & Verified
              </span>
            )}
          </div>

          {metaStatus?.user_linked ? (
            /* Linked State */
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.06] dark:border-white/[0.06]">
                <div className="space-y-1">
                  <div className="text-xs text-[#7A7A7A] dark:text-[#71717a] font-medium">Verified Phone Number</div>
                  <div className="text-xl font-bold font-mono text-[#1D1D1F] dark:text-[#fafafa] tracking-wide">
                    {metaStatus.user_phone}
                  </div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Active for reminders and health record queries</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={handleSendTestAlert}
                    disabled={sendingTest || !metaStatus.configured}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#0052a3] text-white text-xs font-semibold transition-all disabled:opacity-50 disabled:pointer-events-none shadow-sm active:scale-95"
                  >
                    <Send className={`w-3.5 h-3.5 ${sendingTest ? 'animate-bounce' : ''}`} />
                    <span>{sendingTest ? 'Sending via Meta API...' : 'Send Test Health Alert'}</span>
                  </button>

                  <button
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-xs font-semibold transition-all disabled:opacity-50 active:scale-95"
                  >
                    <Unlink className="w-3.5 h-3.5" />
                    <span>{disconnecting ? 'Unlinking...' : 'Unlink Number'}</span>
                  </button>
                </div>
              </div>

              {/* Notification Preferences & Consent Controls */}
              <div className="p-5 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.01] dark:bg-white/[0.01] space-y-4">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#0066CC] dark:text-[#5b8cff]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#1D1D1F] dark:text-[#fafafa]">
                    Notification Consent &amp; Preferences
                  </h3>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-xs text-[#1D1D1F] dark:text-[#fafafa]">
                        Medication Dosage Reminders
                      </div>
                      <div className="text-[11px] text-[#7A7A7A] dark:text-[#71717a]">
                        Receive automated alerts when prescribed medicine is due.
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={savingPrefs}
                      onClick={() => handleTogglePref('medication_reminders_enabled')}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        prefs.medication_reminders_enabled ? 'bg-[#0066CC]' : 'bg-neutral-300 dark:bg-neutral-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          prefs.medication_reminders_enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-black/[0.04] dark:border-white/[0.04]">
                    <div>
                      <div className="font-semibold text-xs text-[#1D1D1F] dark:text-[#fafafa]">
                        Acute Emergency Broadcasts
                      </div>
                      <div className="text-[11px] text-[#7A7A7A] dark:text-[#71717a]">
                        Receive urgent broadcasts for family health emergencies with 108/112 quick-dial.
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={savingPrefs}
                      onClick={() => handleTogglePref('emergency_alerts_enabled')}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        prefs.emergency_alerts_enabled ? 'bg-[#0066CC]' : 'bg-neutral-300 dark:bg-neutral-700'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          prefs.emergency_alerts_enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Meta Connection Telemetry */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.01] dark:bg-white/[0.01]">
                  <div className="text-[#7A7A7A] dark:text-[#71717a] font-medium mb-1">Meta Business Sender</div>
                  <div className="font-semibold text-[#1D1D1F] dark:text-[#fafafa] truncate">
                    {metaStatus.meta_display_phone_number || metaStatus.meta_phone_number_id || 'Official Gateway'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.01] dark:bg-white/[0.01]">
                  <div className="text-[#7A7A7A] dark:text-[#71717a] font-medium mb-1">Quality Rating</div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wide">
                    {metaStatus.quality_rating || 'HIGH'}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl border border-black/[0.06] dark:border-white/[0.06] bg-black/[0.01] dark:bg-white/[0.01]">
                  <div className="text-[#7A7A7A] dark:text-[#71717a] font-medium mb-1">Encryption Protocol</div>
                  <div className="font-semibold text-[#1D1D1F] dark:text-[#fafafa]">
                    End-to-End TLS / Meta
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Unlinked State: Step 1 or Step 2 */
            <div className="space-y-6">
              {!awaitingVerification ? (
                /* Step 1: Input Phone */
                <form onSubmit={handleRequestCode} className="space-y-4 max-w-xl">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#7A7A7A] dark:text-[#a1a1aa]">
                      Enter WhatsApp Phone Number
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={selectedCountry}
                        onChange={(e) => setSelectedCountry(e.target.value)}
                        className="px-3 py-2.5 rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-white dark:bg-[#18181b] text-xs font-medium text-[#1D1D1F] dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code} ({c.country})
                          </option>
                        ))}
                      </select>

                      <div className="relative flex-1">
                        <input
                          type="tel"
                          value={phoneNumberInput}
                          onChange={(e) => setPhoneNumberInput(e.target.value)}
                          placeholder="e.g. 9876543210"
                          className="w-full px-4 py-2.5 rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-white dark:bg-[#18181b] text-sm font-mono text-[#1D1D1F] dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-[#0066CC] placeholder:text-[#a1a1aa]"
                          autoComplete="tel-national"
                        />
                      </div>
                    </div>
                    <p className="text-[11px] text-[#7A7A7A] dark:text-[#71717a]">
                      International E.164 target: <span className="font-mono font-medium text-[#1D1D1F] dark:text-[#fafafa]">{fullE164Number}</span>
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingLink || !isValidPhoneNumber || !metaStatus?.configured}
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#0052a3] text-white text-xs font-semibold transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-95 shadow-sm"
                  >
                    <KeyRound className={`w-3.5 h-3.5 ${submittingLink ? 'animate-spin' : ''}`} />
                    <span>{submittingLink ? 'Dispatching Verification Code...' : 'Send 6-Digit WhatsApp Code'}</span>
                  </button>
                </form>
              ) : (
                /* Step 2: Verification Code Input */
                <form onSubmit={handleVerifyCode} className="space-y-4 max-w-xl p-5 rounded-xl bg-black/[0.02] dark:bg-white/[0.02] border border-black/[0.08] dark:border-white/[0.08]">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#7A7A7A] dark:text-[#a1a1aa]">
                        Enter 6-Digit Code Received via WhatsApp
                      </label>
                      <button
                        type="button"
                        onClick={() => setAwaitingVerification(false)}
                        className="text-xs text-[#0066CC] dark:text-[#5b8cff] hover:underline"
                      >
                        Change Number
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="text"
                        maxLength={6}
                        value={verificationCodeInput}
                        onChange={(e) => setVerificationCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••••"
                        className="w-48 text-center tracking-[0.5em] px-4 py-3 rounded-xl border border-black/[0.1] dark:border-white/[0.1] bg-white dark:bg-[#18181b] text-lg font-mono font-bold text-[#1D1D1F] dark:text-[#fafafa] focus:outline-none focus:ring-2 focus:ring-[#0066CC]"
                        autoFocus
                      />

                      <div className="text-xs text-[#7A7A7A] dark:text-[#71717a] flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Valid for 10 minutes</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={submittingVerify || verificationCodeInput.length !== 6}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-95 shadow-sm"
                    >
                      <CheckCircle2 className={`w-3.5 h-3.5 ${submittingVerify ? 'animate-spin' : ''}`} />
                      <span>{submittingVerify ? 'Verifying...' : 'Confirm & Link WhatsApp'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRequestCode}
                      disabled={submittingLink}
                      className="text-xs text-[#7A7A7A] hover:text-[#1D1D1F] dark:text-[#a1a1aa] dark:hover:text-white transition-colors"
                    >
                      Resend Code
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Recent WhatsApp Message Activity & Real Delivery Receipts */}
        <div className="rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0f0f12] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#0066CC] dark:text-[#5b8cff]" />
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#fafafa]">
                Recent WhatsApp Message Activity &amp; Delivery Receipts
              </h2>
            </div>
            <button
              onClick={reloadLogs}
              disabled={refreshingLogs}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7A7A7A] hover:text-[#0066CC] dark:text-[#a1a1aa] dark:hover:text-[#5b8cff]"
            >
              <RefreshCw className={`w-3 h-3 ${refreshingLogs ? 'animate-spin' : ''}`} />
              <span>Refresh Log</span>
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#7A7A7A] dark:text-[#71717a]">
              No WhatsApp messages recorded yet. Send a test health alert above to verify delivery.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[#7A7A7A] dark:text-[#71717a]">
                    <th className="py-2.5 font-semibold">Type</th>
                    <th className="py-2.5 font-semibold">Recipient</th>
                    <th className="py-2.5 font-semibold">Preview</th>
                    <th className="py-2.5 font-semibold">Status</th>
                    <th className="py-2.5 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.04] dark:divide-white/[0.04]">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-black/[0.01] dark:hover:bg-white/[0.01]">
                      <td className="py-3 font-medium capitalize text-[#1D1D1F] dark:text-[#fafafa]">
                        {log.message_type.replace('_', ' ')}
                      </td>
                      <td className="py-3 font-mono text-[#7A7A7A] dark:text-[#a1a1aa]">
                        {log.recipient_phone}
                      </td>
                      <td className="py-3 max-w-xs truncate text-[#7A7A7A] dark:text-[#a1a1aa]" title={log.body_preview || ''}>
                        {log.body_preview || 'Template message'}
                      </td>
                      <td className="py-3">
                        {getStatusBadge(log.status)}
                      </td>
                      <td className="py-3 text-[#7A7A7A] dark:text-[#71717a]">
                        {new Date(log.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Security, Privacy & Emergency Protocols */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-5 rounded-2xl border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#0f0f12] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#1D1D1F] dark:text-[#fafafa]">
              <ShieldCheck className="w-4 h-4 text-[#0066CC] dark:text-[#5b8cff]" />
              <span>Medical Privacy & Zero Data Sale</span>
            </div>
            <p className="text-[#7A7A7A] dark:text-[#a1a1aa] leading-relaxed text-[11px]">
              All communication initiated via WhatsApp utilizes Meta Cloud APIs with direct webhook verification. Health records are stored exclusively in your private Supabase vault protected by Row-Level Security (RLS). We never sell or share medical metrics.
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-red-500/20 bg-red-500/[0.03] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-red-600 dark:text-red-400">
              <AlertTriangle className="w-4 h-4" />
              <span>Acute Medical Emergency Protocol</span>
            </div>
            <p className="text-red-900/80 dark:text-red-300/80 leading-relaxed text-[11px]">
              WhatsApp alerts are for routine dosage reminders and non-acute tracking only. In the event of chest pain, stroke symptoms, severe trauma, or acute respiratory distress, dial <strong>108 / 112 directly</strong> immediately.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
