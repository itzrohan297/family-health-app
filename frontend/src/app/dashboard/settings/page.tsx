'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  MessageSquare,
  Smartphone,
  Key,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Unlink,
  Copy,
  Check,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

import { DashboardHeader } from '@/components/DashboardHeader'
import { WhatsAppSimulator } from '@/components/WhatsAppSimulator'
import { supabase } from '@/lib/supabase'
import {
  fetchWhatsAppStatus,
  requestWhatsAppLinkCode,
  verifyWhatsAppLink,
  disconnectWhatsApp,
  WhatsAppStatus,
  LinkCodeResponse,
} from '@/lib/services/whatsapp'

export default function SettingsPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const [phoneNumberInput, setPhoneNumberInput] = useState('')
  const [linkCodeInput, setLinkCodeInput] = useState('')
  const [activeCodeData, setActiveCodeData] = useState<LinkCodeResponse | null>(null)

  const [isGeneratingCode, setIsGeneratingCode] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [isDisconnecting, setIsDisconnecting] = useState(false)

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [copiedCode, setCopiedCode] = useState(false)
  const [showMockChat, setShowMockChat] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (user) setUserEmail(user.email || null)

        const status = await fetchWhatsAppStatus()
        setWaStatus(status)
      } catch (err) {
        console.error('Error loading settings page:', err)
      } finally {
        setIsLoading(false)
      }
    }
    loadData()
  }, [])

  const handleGenerateCode = async () => {
    if (!phoneNumberInput.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter your phone number first.' })
      return
    }

    setStatusMessage(null)
    setIsGeneratingCode(true)
    try {
      const res = await requestWhatsAppLinkCode(phoneNumberInput)
      setActiveCodeData(res)
      setLinkCodeInput(res.link_code || '')
      setStatusMessage({
        type: 'success',
        text: 'Verification code generated! Send it from WhatsApp or verify below.',
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to generate link code'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsGeneratingCode(false)
    }
  }

  const handleVerify = async () => {
    if (!phoneNumberInput.trim() || !linkCodeInput.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter both phone number and verification code.' })
      return
    }

    setStatusMessage(null)
    setIsVerifying(true)
    try {
      await verifyWhatsAppLink(phoneNumberInput, linkCodeInput)
      setStatusMessage({ type: 'success', text: 'WhatsApp linked successfully!' })
      const updatedStatus = await fetchWhatsAppStatus()
      setWaStatus(updatedStatus)
      setActiveCodeData(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to verify link'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsVerifying(false)
    }
  }

  const handleDisconnect = async () => {
    setStatusMessage(null)
    setIsDisconnecting(true)
    try {
      await disconnectWhatsApp()
      setStatusMessage({ type: 'success', text: 'WhatsApp integration disconnected.' })
      const updatedStatus = await fetchWhatsAppStatus()
      setWaStatus(updatedStatus)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to disconnect WhatsApp'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsDisconnecting(false)
    }
  }

  const copyCodeToClipboard = () => {
    if (!activeCodeData?.link_code) return
    navigator.clipboard.writeText(`LINK ${activeCodeData.link_code}`)
    setCopiedCode(true)
    setTimeout(() => setCopiedCode(false), 2000)
  }

  return (
    <div className="min-h-screen bg-[#F7F1E8] dark:bg-[#122825] flex flex-col text-[#1D1D1F] dark:text-[#EEF4EF] font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header Title */}
        <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-6 rounded-2xl shadow-card">
          <h1 className="text-xl font-bold tracking-tight text-[#123F3A] dark:text-[#EEF4EF] flex items-center gap-2">
            Account &amp; Integration Settings
          </h1>
          <p className="text-xs text-[#64666A] dark:text-[#8FA69F] mt-1">
            Manage your connected channels, privacy settings, and security controls
          </p>
        </div>

        {/* Notification Status Alert */}
        {statusMessage && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-[#E3FAF2] dark:bg-[#193833]/60 border-[#006241]/30 text-[#123F3A] dark:text-[#E3FAF2]'
                : 'bg-red-50 dark:bg-red-950/50 border-red-200 text-red-800 dark:text-red-300'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#006241]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* WhatsApp Integration Card */}
        <div className="bg-white dark:bg-[#16332E] border border-[#E1DCD3] dark:border-white/10 p-6 rounded-2xl shadow-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <MessageSquare className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  WhatsApp Business Assistant
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    Official Cloud API
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Chat with your Family Health AI Assistant directly on WhatsApp
                </p>
              </div>
            </div>

            {/* Connection Status Badge */}
            <div className="shrink-0">
              {isLoading ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin" /> Loading status...
                </div>
              ) : waStatus?.connected ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-semibold border border-emerald-200 dark:border-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Connected &amp; Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold border border-slate-200 dark:border-slate-700">
                  <AlertCircle className="h-3.5 w-3.5" /> Not Connected
                </span>
              )}
            </div>
          </div>

          {/* Sandbox & Simulator Navigation Banner */}
          <div className="bg-[#FAF9F6] dark:bg-[#0D1C1A] border border-[#E3EAE5] dark:border-white/10 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 flex items-center justify-center font-bold">
                <MessageSquare className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Interactive Mock WhatsApp Sandbox (₹0 Meta-Free)
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Test simulated message parsing, document uploads, and commands
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMockChat((prev) => !prev)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
              >
                <span>{showMockChat ? 'Hide Inline Chat' : 'Test Inline Chat'}</span>
                {showMockChat ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
              <Link
                href="/dashboard/settings/integrations/whatsapp"
                className="px-3.5 py-1.5 rounded-xl bg-[#008069] text-white text-xs font-semibold hover:bg-[#006e5a] transition-colors shadow-sm inline-flex items-center gap-1.5"
              >
                <span>Dedicated Sandbox</span>
                &rarr;
              </Link>
            </div>
          </div>

          {/* Inline WhatsApp Simulator Drawer */}
          {showMockChat && (
            <div className="border border-[#E3EAE5] dark:border-white/10 rounded-2xl overflow-hidden shadow-card-elevated animate-in fade-in duration-150">
              <WhatsAppSimulator connectedPhone={waStatus?.phone_number} />
            </div>
          )}

          {/* Connected State Content */}
          {waStatus?.connected ? (
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/50 p-5 rounded-2xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Linked Phone Number
                  </p>
                  <p className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 text-emerald-600" />
                    +{waStatus.phone_number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDisconnect}
                  disabled={isDisconnecting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors disabled:opacity-50"
                >
                  {isDisconnecting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Unlink className="h-3.5 w-3.5" /> Disconnect WhatsApp
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Your WhatsApp number is linked to your Family Health account. You can message our WhatsApp Business Assistant at any time to ask questions like:
              </p>
              <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1 font-medium">
                <li>&quot;Show my active medicines&quot;</li>
                <li>&quot;What was my latest lab test result?&quot;</li>
                <li>&quot;Summarize recent health records&quot;</li>
              </ul>
            </div>
          ) : (
            /* Unconnected State Setup Form */
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Step 1: Enter Phone Number */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    1. Enter WhatsApp Phone Number
                  </label>
                  <input
                    type="text"
                    value={phoneNumberInput}
                    onChange={(e) => setPhoneNumberInput(e.target.value)}
                    placeholder="+14155552671"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateCode}
                    disabled={isGeneratingCode || !phoneNumberInput.trim()}
                    className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {isGeneratingCode ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Key className="h-3.5 w-3.5" /> Generate Link Code
                      </>
                    )}
                  </button>
                </div>

                {/* Step 2: Verification Code */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    2. Enter 6-Digit Link Code
                  </label>
                  <input
                    type="text"
                    value={linkCodeInput}
                    onChange={(e) => setLinkCodeInput(e.target.value)}
                    placeholder="123456"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 text-sm rounded-xl px-3 py-2 font-mono tracking-wider focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleVerify}
                    disabled={isVerifying || !linkCodeInput.trim() || !phoneNumberInput.trim()}
                    className="w-full mt-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {isVerifying ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verify &amp; Link Account
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Generated Code Display Box */}
              {activeCodeData && (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                      One-Time WhatsApp Link Command:
                    </p>
                    <p className="text-lg font-mono font-bold text-emerald-900 dark:text-emerald-100 mt-0.5">
                      LINK {activeCodeData.link_code}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={copyCodeToClipboard}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 text-xs font-medium hover:bg-emerald-100 transition-colors"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCode ? 'Copied Command!' : 'Copy Command'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI & Vision Diagnostics Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
                AI &amp; Vision Engine Diagnostics
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Inspect real-time health checks, model latencies, and connectivity across Ollama, Gemini, and in-browser OCR.
              </p>
            </div>
            <Link
              href="/dashboard/settings/ai-diagnostics"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-colors shrink-0 shadow-sm"
            >
              <span>View Diagnostics</span>
            </Link>
          </div>
        </div>

        {/* Security & Isolation Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-sm space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <Lock className="h-4 w-4 text-emerald-600" />
            Medical Privacy &amp; Row-Level Security Safeguards
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            WhatsApp identity linking is strictly isolated to your verified account user ID. Phone numbers are verified through explicit single-user OTP challenges. Cross-tenant access to another user&apos;s medical context or family members is strictly blocked with HTTP 403 Forbidden checks.
          </p>
        </div>
      </main>
    </div>
  )
}
