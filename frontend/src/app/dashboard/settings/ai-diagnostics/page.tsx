'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Cpu,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Server,
  Cloud,
  Database,
  Eye,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { testAiProviderConnections, AIHealthStatus } from '@/lib/services/ai'
import { supabase } from '@/lib/supabase'

export default function AIDiagnosticsPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [providers, setProviders] = useState<AIHealthStatus[]>([])
  const [isPinging, setIsPinging] = useState(false)
  const [lastTested, setLastTested] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserEmail(user.email || null)
    })
    runDiagnostics()
  }, [])

  async function runDiagnostics() {
    setIsPinging(true)
    try {
      const results = await testAiProviderConnections()
      setProviders(results)
      setLastTested(new Date().toLocaleTimeString())
    } catch (err) {
      console.error('Error running AI diagnostics:', err)
    } finally {
      setIsPinging(false)
    }
  }

  const onlineCount = providers.filter((p) => p.online).length

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] font-sans pb-24 lg:pb-12">
      <DashboardHeader userEmail={userEmail} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Settings</span>
          </Link>

          <button
            type="button"
            onClick={runDiagnostics}
            disabled={isPinging}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-teal-600/30 bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs font-bold hover:bg-teal-100 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isPinging ? 'animate-spin' : ''}`} />
            <span>{isPinging ? 'Testing...' : 'Refresh Health Checks'}</span>
          </button>
        </div>

        {/* Hero Card */}
        <div className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-teal-50 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                AI &amp; Vision Engine Diagnostics
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live verification of local Ollama models, Gemini Cloud fallback, Supabase vault, and in-browser OCR
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                onlineCount > 0
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300'
              }`}
            >
              <Zap className="h-3.5 w-3.5 text-emerald-600" />
              <span>{onlineCount} of {providers.length} Systems Active</span>
            </span>
          </div>
        </div>

        {/* Provider Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p, idx) => {
            const isOllama = p.provider_name.toLowerCase().includes('ollama')
            const isGemini = p.provider_name.toLowerCase().includes('gemini')
            const isDb = p.provider_name.toLowerCase().includes('supabase')
            const isOcr = p.provider_name.toLowerCase().includes('browser')

            return (
              <div
                key={idx}
                className="bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
                      {isOllama && <Server className="h-4 w-4 text-teal-600" />}
                      {isGemini && <Cloud className="h-4 w-4 text-blue-600" />}
                      {isDb && <Database className="h-4 w-4 text-emerald-600" />}
                      {isOcr && <Eye className="h-4 w-4 text-purple-600" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{p.provider_name}</h3>
                      <p className="text-[11px] text-slate-500 font-mono truncate max-w-[200px]">{p.model_name || p.base_url}</p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      p.online
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300'
                        : p.configured
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300'
                    }`}
                  >
                    {p.online ? (
                      <>
                        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                        <span>Online</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3 w-3 text-amber-600" />
                        <span>{p.configured ? 'Standby' : 'Unconfigured'}</span>
                      </>
                    )}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                  {p.detail}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                  <span>Latency: {p.latency_ms !== null && p.latency_ms !== undefined ? `${p.latency_ms} ms` : 'N/A'}</span>
                  <span>Type: {p.is_cloud ? 'Cloud Service' : 'On-Device / Local'}</span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Informational Guidance Footer */}
        <div className="bg-slate-100 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0" />
            <span>Zero-Budget Reliability: The app gracefully fails over to deterministic clinical knowledge if AI APIs are offline.</span>
          </div>
          {lastTested && <span className="text-[11px] shrink-0">Checked at {lastTested}</span>}
        </div>
      </main>
    </div>
  )
}
