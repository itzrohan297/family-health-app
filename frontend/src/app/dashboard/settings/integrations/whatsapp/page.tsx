'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  MessageSquare,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { WhatsAppSimulator } from '@/components/WhatsAppSimulator'
import { supabase } from '@/lib/supabase'
import { fetchWhatsAppStatus, WhatsAppStatus } from '@/lib/services/whatsapp'

export default function WhatsAppIntegrationPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [status, setStatus] = useState<WhatsAppStatus | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserEmail(user.email || null)
      }
    })
    fetchWhatsAppStatus().then((s) => {
      setStatus(s)
    })
  }, [])

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      {/* Sub Header Navigation Bar */}
      <div className="border-b border-[#E3EAE5] dark:border-white/10 bg-white/70 dark:bg-[#122825]/70 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8 text-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-1 font-semibold text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Sanctuary Settings</span>
            </Link>
            <span className="text-[#E3EAE5] dark:text-white/20">•</span>
            <span className="font-bold text-[#237C70] dark:text-[#38A394] flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              WhatsApp Integration (Mock Simulator)
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[#697873] dark:text-[#8FA69F] text-[11px] font-medium">
            <ShieldCheck className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
            <span>₹0 Free Sandbox</span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12 space-y-6">
        {/* Banner */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card">
          <div className="space-y-1">
            <div className="flex items-center space-x-2.5">
              <div className="p-2.5 bg-[#DDF2E8] dark:bg-[#193833] rounded-2xl text-[#237C70] dark:text-[#38A394]">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#123F3A] dark:text-[#EEF4EF] tracking-tight">
                WhatsApp Health Sanctuary Simulator
              </h1>
            </div>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-2xl pl-11">
              Test automated document uploads, medical report queries, and vault status commands in an interactive, zero-cost mock sandbox without requiring paid Meta API credentials.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/settings"
              className="px-4 py-2 text-xs font-semibold rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-colors"
            >
              Account Linking Settings
            </Link>
          </div>
        </div>

        {/* Sandbox Architecture & Privacy Disclosure */}
        <div className="bg-[#DDF2E8]/60 dark:bg-[#193833]/40 border border-[#237C70]/20 rounded-2xl p-4 flex items-start space-x-3 text-xs">
          <ShieldCheck className="w-5 h-5 text-[#237C70] dark:text-[#38A394] shrink-0 mt-0.5" />
          <div className="text-[#123F3A] dark:text-[#DDF2E8] space-y-1">
            <strong className="font-semibold">Live Sandbox Mode Disclosure:</strong>
            <p className="text-[11px] leading-relaxed">
              This interactive environment simulates how Meta WhatsApp Cloud API webhooks operate without incurring recurring vendor charges. Documents attached in this simulator are vaulted to your authenticated private Supabase storage with 100% strict Row-Level Security (RLS). Production external WhatsApp messaging requires Meta Business verification and webhook token configuration.
            </p>
          </div>
        </div>

        {/* WhatsApp Chat Simulator Component */}
        <WhatsAppSimulator connectedPhone={status?.phone_number} />
      </main>
    </div>
  )
}
