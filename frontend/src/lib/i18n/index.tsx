'use client'

import React, { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react'
import { supabase } from '@/lib/supabase'

import en from './locales/en.json'
import hi from './locales/hi.json'
import gu from './locales/gu.json'
import ta from './locales/ta.json'
import te from './locales/te.json'
import ml from './locales/ml.json'
import kn from './locales/kn.json'

export type LanguageCode = 'en' | 'hi' | 'gu' | 'ta' | 'te' | 'ml' | 'kn'

export interface LanguageOption {
  code: LanguageCode
  name: string
  nativeName: string
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
]

type DictionaryObject = Record<string, unknown>

const dictionaries: Record<LanguageCode, DictionaryObject> = {
  en: en as DictionaryObject,
  hi: hi as DictionaryObject,
  gu: gu as DictionaryObject,
  ta: ta as DictionaryObject,
  te: te as DictionaryObject,
  ml: ml as DictionaryObject,
  kn: kn as DictionaryObject,
}

interface LanguageContextType {
  language: LanguageCode
  setLanguage: (lang: LanguageCode) => void
  t: (key: string, defaultValue?: string) => string
}

const LanguageContext = createContext<LanguageContextType>({
  language: 'en',
  setLanguage: () => {},
  t: (key, defaultValue) => defaultValue || key,
})

const STORAGE_KEY = 'family_health_preferred_lang'

const listeners = new Set<() => void>()

function subscribeLang(callback: () => void) {
  listeners.add(callback)
  return () => {
    listeners.delete(callback)
  }
}

function getStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'en'
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode
    if (saved && dictionaries[saved]) return saved
  } catch {
    // Fall back to default 'en'
  }
  return 'en'
}

function getServerLanguage(): LanguageCode {
  return 'en'
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const persistedLang = useSyncExternalStore(subscribeLang, getStoredLanguage, getServerLanguage)
  const [overrideLang, setOverrideLang] = useState<LanguageCode | null>(null)

  const language = overrideLang || persistedLang

  // Sync with user's authenticated Supabase account profile across devices
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      const cloudPref = user?.user_metadata?.preferred_language as LanguageCode | undefined
      if (cloudPref && dictionaries[cloudPref] && cloudPref !== language) {
        setOverrideLang(cloudPref)
        try {
          localStorage.setItem(STORAGE_KEY, cloudPref)
          listeners.forEach((l) => l())
        } catch {
          // Ignore storage error
        }
      }
    }).catch(() => {})
  }, [])

  const setLanguage = (lang: LanguageCode) => {
    if (dictionaries[lang]) {
      setOverrideLang(lang)
      try {
        localStorage.setItem(STORAGE_KEY, lang)
        listeners.forEach((l) => l())
      } catch {
        // Ignore storage write error
      }

      // Persist to user's account for cross-device consistency (Phone <-> Laptop)
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          supabase.auth.updateUser({
            data: { preferred_language: lang },
          }).catch((err) => {
            console.warn('Could not sync language preference to Supabase account:', err)
          })
        }
      }).catch(() => {})
    }
  }

  // Nested object value lookup by path e.g. "banner.title" with missing-key detection
  const t = (key: string, defaultValue?: string): string => {
    const keys = key.split('.')
    let dict: unknown = dictionaries[language as LanguageCode]
    for (const k of keys) {
      if (dict && typeof dict === 'object' && k in (dict as Record<string, unknown>)) {
        dict = (dict as Record<string, unknown>)[k]
      } else {
        dict = undefined
        break
      }
    }

    if (typeof dict === 'string') {
      return dict
    }

    // Fallback to English dictionary
    let fallback: unknown = dictionaries['en']
    for (const k of keys) {
      if (fallback && typeof fallback === 'object' && k in (fallback as Record<string, unknown>)) {
        fallback = (fallback as Record<string, unknown>)[k]
      } else {
        fallback = undefined
        break
      }
    }

    if (typeof fallback === 'string') {
      if (process.env.NODE_ENV === 'development' && language !== 'en') {
        console.warn(`[i18n] Missing key "${key}" in "${language}", falling back to English.`)
      }
      return fallback
    }

    if (process.env.NODE_ENV === 'development') {
      console.warn(`[i18n] Missing translation key "${key}" in all dictionaries.`)
    }

    return defaultValue || key
  }

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useTranslation() {
  return useContext(LanguageContext)
}
