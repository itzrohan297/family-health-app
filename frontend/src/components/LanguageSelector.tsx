'use client'

import React from 'react'
import { Globe } from 'lucide-react'
import { useTranslation, SUPPORTED_LANGUAGES, LanguageCode } from '@/lib/i18n'

interface LanguageSelectorProps {
  compact?: boolean
  className?: string
}

export function LanguageSelector({ compact = false, className = '' }: LanguageSelectorProps) {
  const { language, setLanguage } = useTranslation()

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-foreground shadow-sm hover:bg-muted transition-colors">
        <Globe className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as LanguageCode)}
          suppressHydrationWarning
          className="bg-transparent font-medium text-foreground text-xs focus:outline-none cursor-pointer pr-0.5 max-w-[70px] sm:max-w-[110px] lg:max-w-none truncate"
          aria-label="Select Preferred Language"
        >
          {SUPPORTED_LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code} className="bg-card text-foreground py-1">
              {compact ? `${lang.code.toUpperCase()}` : `${lang.nativeName} (${lang.name})`}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
