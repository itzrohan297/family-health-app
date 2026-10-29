'use client'

import React, { useState } from 'react'
import { PhoneCall, ShieldAlert, Check, Copy } from 'lucide-react'

export function Emergency108Bar() {
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null)

  const copyToClipboard = async (num: string) => {
    try {
      await navigator.clipboard.writeText(num)
      setCopiedNumber(num)
      setTimeout(() => setCopiedNumber(null), 2500)
    } catch {
      // Ignore clipboard write failures on restricted browsers
    }
  }

  return (
    <section
      aria-label="Emergency Medical Response"
      className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-rose-700 via-rose-600 to-red-600 text-white p-4 sm:p-5 shadow-lg shadow-rose-900/20 border border-rose-500/40"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left info column */}
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-white shadow-inner backdrop-blur-sm">
            <ShieldAlert className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs uppercase tracking-wider font-extrabold bg-white/20 text-white px-2 py-0.5 rounded-full backdrop-blur-sm">
                24x7 India Emergency
              </span>
              <span className="text-[11px] text-rose-100 hidden sm:inline">
                Toll-Free Immediate Dispatch
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white mt-1">
              Medical Emergency Response (108 / 112)
            </h2>
            <p className="text-xs text-rose-100 max-w-xl mt-0.5 leading-relaxed">
              One-tap direct dial for ambulance, trauma, casualty dispatch, and national emergency assistance.
            </p>
            <p className="text-[10px] text-rose-200 mt-1 italic hidden sm:block">
              Desktop note: Tapping connects to VoIP/dialer. On landline or smartphone, dial 108 directly.
            </p>
          </div>
        </div>

        {/* Right action column: 108 Primary + 112 Secondary */}
        <div className="flex items-center gap-2.5 flex-wrap shrink-0">
          {/* Primary 108 Call Button */}
          <a
            href="tel:108"
            className="inline-flex items-center gap-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 active:scale-95 px-4 py-2.5 text-sm font-extrabold shadow-md transition-all touch-manipulation focus:outline-none focus:ring-2 focus:ring-white"
            title="Dial 108 for Emergency Ambulance"
          >
            <PhoneCall className="h-4 w-4 animate-bounce text-rose-600" />
            <span>Call 108 (Ambulance)</span>
          </a>

          {/* Secondary 112 Call Button */}
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-900/40 hover:bg-rose-900/60 active:scale-95 border border-white/30 text-white px-3.5 py-2.5 text-xs font-bold backdrop-blur-sm transition-all touch-manipulation"
            title="Dial 112 for All-in-One National Emergency"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            <span>Call 112 (All-in-One)</span>
          </a>

          {/* Quick Copy Fallback for Desktop */}
          <button
            type="button"
            onClick={() => copyToClipboard('108')}
            className="hidden lg:inline-flex items-center gap-1 text-[11px] font-semibold text-rose-200 hover:text-white px-2 py-2 transition-colors"
            title="Copy 108 to clipboard"
          >
            {copiedNumber === '108' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                <span>Copied 108</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy 108</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  )
}
