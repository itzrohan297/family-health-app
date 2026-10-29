'use client'

import React, { useState, useEffect } from 'react'
import { Camera, Sparkles, Heart } from 'lucide-react'
import {
  PHOTO_FRAMES,
  FamilyMemoryPhoto,
  fetchFamilyMemory,
  MEMORY_UPDATED_EVENT,
} from '@/lib/services/family-memories'

interface FamilyMemoryCardProps {
  onOpenStudio: () => void
  className?: string
}

export function FamilyMemoryCard({ onOpenStudio, className = '' }: FamilyMemoryCardProps) {
  const [memory, setMemory] = useState<FamilyMemoryPhoto | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    async function load() {
      try {
        const data = await fetchFamilyMemory()
        if (!ignore) setMemory(data)
      } catch (err) {
        console.warn('Error loading family memory:', err)
      } finally {
        if (!ignore) setIsLoading(false)
      }
    }
    load()

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<FamilyMemoryPhoto | null>
      setMemory(customEvent.detail || null)
    }

    window.addEventListener(MEMORY_UPDATED_EVENT, handleUpdate)
    return () => {
      ignore = true
      window.removeEventListener(MEMORY_UPDATED_EVENT, handleUpdate)
    }
  }, [])

  if (isLoading) {
    return null
  }

  const activeFrame = PHOTO_FRAMES.find((f) => f.id === memory?.frameId) || PHOTO_FRAMES[0]

  if (!memory) {
    return (
      <div
        className={`rounded-3xl border border-dashed border-[#237C70]/30 bg-gradient-to-tr from-[#FAF9F6] to-[#EEF4EF] dark:from-[#0D1C1A] dark:to-[#16332E] p-6 text-center space-y-3 ${className}`}
      >
        <div className="h-11 w-11 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] flex items-center justify-center mx-auto shadow-sm">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">
            Family Memories Photo Frame
          </h3>
          <p className="text-xs text-[#697873] dark:text-[#8FA69F] max-w-sm mx-auto mt-0.5">
            Personalize your health sanctuary with a framed family portrait and 8 Gen-Z archival frames.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenStudio}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#237C70] hover:bg-[#123F3A] text-white px-4 py-2 text-xs font-bold shadow-sm transition-all"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Add Family Portrait</span>
        </button>
      </div>
    )
  }

  return (
    <div
      className={`rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-5 sm:p-6 shadow-sm space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-[#237C70]" />
          <h3 className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">
            Family Sanctuary Memories
          </h3>
          <span className="text-[10px] font-semibold text-[#237C70] bg-[#DDF2E8] dark:bg-[#193833] px-2 py-0.5 rounded-full">
            {activeFrame.name}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenStudio}
          className="text-xs font-bold text-[#237C70] dark:text-[#38A394] hover:underline flex items-center gap-1"
        >
          <span>Change Frame / Photo</span>
        </button>
      </div>

      <div className="max-w-md mx-auto">
        <div className={`w-full transition-all duration-300 ${activeFrame.containerClasses}`}>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={memory.photoUrl}
              alt={memory.caption || 'Family sanctuary memory'}
              className={`h-full w-full ${activeFrame.imageClasses}`}
            />
          </div>
          {memory.caption && (
            <p className={activeFrame.captionClasses}>{memory.caption}</p>
          )}
        </div>
      </div>
    </div>
  )
}
