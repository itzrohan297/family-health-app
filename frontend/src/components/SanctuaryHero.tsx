'use client'

import React, { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Sparkles,
  Plus,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Camera,
} from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { FamilyMember, MedicalReport } from '@/lib/mock-data'
import { UploadButton } from '@/components/UploadButton'
import { EmergencyQR } from '@/components/EmergencyQR'

interface SanctuaryHeroProps {
  displayName?: string
  familyMembers: FamilyMember[]
  onAddMember: () => void
  onReportUploaded: (report: MedicalReport) => void
  onOpenFamilyPhoto?: () => void
}

const SANCTUARY_SCENES = [
  {
    src: '/images/hospital-atrium.svg',
    title: 'Sunlit Botanical Hospital Atrium',
    description: 'Indoor healing garden with biophilic daylight architecture',
    badge: 'Private Vault Active',
  },
  {
    src: '/images/sanctuary-garden.svg',
    title: 'Sanctuary Healing Courtyard',
    description: 'Botanical air purification and tranquil recovery pergola',
    badge: 'AES-256 Vault Guarded',
  },
  {
    src: '/images/morning-sunlight.svg',
    title: 'Daylight Recovery Pavilion',
    description: 'Calm morning sunlight, reduced clinical anxiety, and peaceful care',
    badge: 'RLS Row-Guarded',
  },
  {
    src: '/images/wellness-botanical.svg',
    title: 'Holistic Family Wellness',
    description: 'Centralized medical security designed for lifelong health',
    badge: 'Zero-Knowledge Privacy',
  },
]

export function SanctuaryHero({
  displayName,
  familyMembers,
  onAddMember,
  onReportUploaded,
  onOpenFamilyPhoto,
}: SanctuaryHeroProps) {
  const { t } = useTranslation()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mediaQuery.matches)
    if (mediaQuery.matches) {
      setIsPlaying(false)
    }

    const handleChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches)
      if (e.matches) setIsPlaying(false)
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  // Auto-rotation timer (10 seconds)
  useEffect(() => {
    if (!isPlaying || reducedMotion) {
      if (timerRef.current) clearInterval(timerRef.current)
      return
    }

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SANCTUARY_SCENES.length)
    }, 10000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [isPlaying, reducedMotion])

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? SANCTUARY_SCENES.length - 1 : prev - 1))
  }

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % SANCTUARY_SCENES.length)
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  const activeScene = SANCTUARY_SCENES[currentIndex]

  return (
    <section
      aria-label="Sanctuary Overview and Peaceful Visuals"
      className="relative overflow-hidden rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 lg:p-10 shadow-card"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Column: Reassuring Personalized Greeting & Primary Actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-3 py-1 text-xs font-bold text-[#123F3A] dark:text-[#DDF2E8] border border-[#237C70]/20">
            <Sparkles className="h-3.5 w-3.5 text-[#237C70] dark:text-[#38A394]" />
            <span>A Calm, Intelligent Healthcare Sanctuary</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#123F3A] dark:text-[#EEF4EF] leading-tight">
              {getGreeting()},{' '}
              {displayName ? (
                <span className="text-[#237C70] dark:text-[#38A394] capitalize">{displayName}</span>
              ) : (
                <Link
                  href="/dashboard/profile"
                  className="text-[#237C70] dark:text-[#38A394] hover:underline"
                >
                  Set up your profile
                </Link>
              )}
            </h1>
            <p className="text-sm sm:text-base text-[#697873] dark:text-[#8FA69F] leading-relaxed max-w-xl">
              Centralized medical records, verified clinical OCR extractions, and coordinated healthcare for your entire family in one secure sanctuary.
            </p>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {/* Action 1: Scan Medicine / Rx */}
            <Link
              href="/dashboard/medicines/scanner"
              className="inline-flex items-center gap-2 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-150 shadow-sm active:scale-[0.98]"
            >
              <Camera className="h-4 w-4 text-emerald-100" />
              <span>Scan Medicine</span>
            </Link>

            {/* Action 2: Upload Medical Report */}
            <UploadButton members={familyMembers} onReportUploaded={onReportUploaded} />

            {/* Action 3: Add Family Member */}
            <button
              type="button"
              onClick={onAddMember}
              className="inline-flex items-center gap-2 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#16332E] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] dark:hover:bg-[#193833] transition-all duration-150 shadow-sm active:scale-[0.98]"
            >
              <Plus className="h-4 w-4 text-[#237C70] dark:text-[#38A394]" />
              <span>{t('banner.addMember', 'Add Family Member')}</span>
            </button>

            {/* Action 4: Emergency QR */}
            <EmergencyQR members={familyMembers} />

            {/* Action 5: Family Memories Studio Quick Trigger */}
            {onOpenFamilyPhoto && (
              <button
                type="button"
                onClick={onOpenFamilyPhoto}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-all duration-150 shadow-sm active:scale-[0.98]"
                title="Open Family Photo Memories Studio"
              >
                <Camera className="h-4 w-4 text-[#237C70]" />
                <span className="hidden sm:inline">Family Photo Studio</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Serene Living Sanctuary Rotating Visual Anchor */}
        <div className="lg:col-span-5 relative">
          <div className="relative rounded-2xl overflow-hidden border border-[#E3EAE5] dark:border-white/10 shadow-lg aspect-[16/10] bg-gradient-to-tr from-[#EEF4EF] to-[#FAF9F6]">
            {/* Rotating Visual Stack with Crossfade */}
            {SANCTUARY_SCENES.map((scene, idx) => (
              <div
                key={scene.src}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  idx === currentIndex ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <Image
                  src={scene.src}
                  alt={scene.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 440px"
                  className="object-cover"
                  priority={idx === 0}
                />
              </div>
            ))}

            {/* Ambient Soft Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#123F3A]/45 via-transparent to-transparent pointer-events-none z-20" />

            {/* Top-Right Visual Controls (Prev, Pause/Play, Next) */}
            <div className="absolute top-3 right-3 z-30 flex items-center gap-1.5 rounded-full bg-black/40 backdrop-blur-md p-1 border border-white/20 text-white shadow-md">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous sanctuary scene"
                className="h-6 w-6 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
                title="Previous scene"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? 'Pause peaceful visual rotation' : 'Resume peaceful visual rotation'}
                className="h-6 w-6 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
                title={isPlaying ? 'Pause rotation' : 'Resume rotation'}
              >
                {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next sanctuary scene"
                className="h-6 w-6 rounded-full flex items-center justify-center hover:bg-white/20 transition-colors"
                title="Next scene"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Bottom Glassmorphism Status Badge */}
            <div className="absolute bottom-3 left-3 right-3 z-30 rounded-xl bg-white/95 dark:bg-[#122825]/95 backdrop-blur-md p-2.5 border border-white/60 dark:border-white/10 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-[11px] font-bold text-[#123F3A] dark:text-[#EEF4EF] truncate">
                  {activeScene.title}
                </span>
              </div>

              {/* Indicator Dots */}
              <div className="flex items-center gap-1 shrink-0 ml-2">
                {SANCTUARY_SCENES.map((_, dotIdx) => (
                  <button
                    key={dotIdx}
                    type="button"
                    onClick={() => setCurrentIndex(dotIdx)}
                    aria-label={`Jump to scene ${dotIdx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      dotIdx === currentIndex ? 'w-4 bg-[#237C70]' : 'w-1.5 bg-[#697873]/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
