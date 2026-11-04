'use client'

import React, { useState, useEffect } from 'react'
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
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import {
  fetchWhatsAppMetaStatus,
  requestWhatsAppLink,
  verifyWhatsAppCode,
  sendTestWhatsAppAlert,
  disconnectWhatsApp,
  WhatsAppMetaStatus,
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
  const [loading, setLoading] = useState(true)

  // Linking form state
  const [selectedCountry, setSelectedCountry] = useState('+91')
  const [phoneNumberInput, setPhoneNumberInput] = useState('')
  const [verificationCodeInput, setVerificationCodeInput] = useState('')
  const [awaitingVerification, setAwaitingVerification] = useState(false)
  const [verificationExpiry, setVerificationExpiry] = useState<string | null>(null)

  // Action states
  const [submittingLink, setSubmittingLink] = useState(false)
  const [submittingVerify, setSubmittingVerify] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  // Feedback notifications
  const [successBanner, setSuccessBanner] = useState<string | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const loadStatus = async () => {
    setLoading(true)
    setErrorBanner(null)
    try {
      const status = await fetchWhatsAppMetaStatus()
      setMetaStatus(status)
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Could not reach server')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserEmail(user.email || null)
      }
    })
    loadStatus()
  }, [])

  // Full E.164 phone number compute
  const cleanDigits = phoneNumberInput.replace(/\D/g, '')
  const fullE164Number = `${selectedCountry}${cleanDigits}`
  const isValidPhoneNumber = cleanDigits.length >= 7 && cleanDigits.length <= 12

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
      await loadStatus()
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
      setSuccessBanner(`Test alert dispatched via Meta Cloud API! (ID: ${res.meta_message_id})`)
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
      await loadStatus()
    } catch (err: unknown) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to unlink WhatsApp.')
    } finally {
      setDisconnecting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#09090b] text-[#1D1D1F] dark:text-[#fafafa] flex flex-col font-sans transition-colors duration-200">
      <DashboardHeader userEmail={userEmail} />

      {/* Sub Header Navigation Bar with SBWOC glass styling */}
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
              onClick={loadStatus}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-black/[0.08] dark:border-white/[0.1] bg-white dark:bg-black/40 text-[11px] font-medium text-[#7A7A7A] dark:text-[#a1a1aa] hover:text-[#1D1D1F] dark:hover:text-white transition-colors"
              title="Refresh connection status"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Status</span>
            </button>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12 space-y-6">
        {/* Banner Messages */}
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
                WhatsApp Health Alerts & Vault
              </h1>
              <p className="text-sm text-[#7A7A7A] dark:text-[#a1a1aa] max-w-xl leading-relaxed">
                Receive instant medication dosage reminders, critical lab report summaries, and emergency vitals notifications directly on your verified WhatsApp.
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

        {/* Server Configuration Notice if credentials missing */}
        {!loading && !metaStatus?.configured && (
          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-5 sm:p-6 text-xs sm:text-sm space-y-3">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h3 className="font-semibold text-amber-900 dark:text-amber-200">
                  Meta WhatsApp Cloud API Credentials Not Configured
                </h3>
                <p className="text-amber-800/90 dark:text-amber-300/80 leading-relaxed text-xs">
                  To send and receive real WhatsApp messages, the server requires Meta Business WhatsApp credentials. No mock simulation or fake messages will be shown.
                </p>
                <div className="bg-black/5 dark:bg-black/40 rounded-lg p-3 font-mono text-[11px] text-[#1D1D1F] dark:text-[#fafafa] space-y-1 border border-black/[0.06] dark:border-white/[0.08]">
                  <div>WHATSAPP_ACCESS_TOKEN=&lt;EAAG...YourMetaSystemUserToken&gt;</div>
                  <div>WHATSAPP_PHONE_NUMBER_ID=&lt;1000...YourPhoneNumberId&gt;</div>
                  <div>WHATSAPP_VERIFY_TOKEN=&lt;YourWebhookVerificationSecret&gt;</div>
                </div>
                <div className="pt-1 text-[11px] text-amber-800/80 dark:text-amber-300/70">
                  Configure these in your environment variables on Vercel or in <code className="px-1 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono">.env.local</code> for local development.
                </div>
              </div>
            </div>
          </div>
        )}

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

        {/* Security, Privacy & Indian Emergency Protocols */}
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
