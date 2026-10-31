'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Camera,
  Upload,
  Sparkles,
  Check,
  Trash2,
  RefreshCw,
  Heart,
  AlertCircle,
  X,
} from 'lucide-react'
import {
  PHOTO_FRAMES,
  FamilyMemoryPhoto,
  fetchFamilyMemory,
  saveFamilyMemory,
  uploadFamilyPhoto,
  deleteFamilyMemory,
  MEMORY_UPDATED_EVENT,
} from '@/lib/services/family-memories'

interface FamilyPhotoStudioProps {
  isOpen?: boolean
  onClose?: () => void
  isModal?: boolean
}

export function FamilyPhotoStudio({ isOpen = true, onClose, isModal = false }: FamilyPhotoStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [currentMemory, setCurrentMemory] = useState<FamilyMemoryPhoto | null>(null)
  const [selectedFrameId, setSelectedFrameId] = useState<string>('sage_minimal')
  const [captionInput, setCaptionInput] = useState<string>('')
  const [previewFile, setPreviewFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Load existing family memory
  const loadMemory = async () => {
    try {
      setIsLoading(true)
      const data = await fetchFamilyMemory()
      if (data) {
        setCurrentMemory(data)
        setSelectedFrameId(data.frameId || 'sage_minimal')
        setCaptionInput(data.caption || '')
        setPreviewUrl(data.photoUrl)
      }
    } catch (err) {
      console.warn('Failed to load family memory:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadMemory()

    const handleUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<FamilyMemoryPhoto | null>
      if (customEvent.detail) {
        setCurrentMemory(customEvent.detail)
        setSelectedFrameId(customEvent.detail.frameId)
        setCaptionInput(customEvent.detail.caption || '')
        setPreviewUrl(customEvent.detail.photoUrl)
      } else {
        setCurrentMemory(null)
        setPreviewUrl(null)
        setCaptionInput('')
      }
    }

    window.addEventListener(MEMORY_UPDATED_EVENT, handleUpdate)
    return () => window.removeEventListener(MEMORY_UPDATED_EVENT, handleUpdate)
  }, [])

  if (isModal && !isOpen) return null

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setStatusMessage({ type: 'error', text: 'Photo must be under 5 MB in size' })
      return
    }

    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      setStatusMessage({ type: 'error', text: 'Please choose a valid JPG, PNG, or WEBP photo' })
      return
    }

    setPreviewFile(file)
    const localUrl = URL.createObjectURL(file)
    setPreviewUrl(localUrl)
    setStatusMessage(null)
  }

  const handleSave = async () => {
    if (!previewUrl) {
      setStatusMessage({ type: 'error', text: 'Please select a family photo first' })
      return
    }

    setIsSaving(true)
    setStatusMessage(null)

    try {
      let finalPhotoUrl = previewUrl

      // If a new local file was selected, upload it to private storage
      if (previewFile) {
        finalPhotoUrl = await uploadFamilyPhoto(previewFile)
      }

      const saved = await saveFamilyMemory({
        id: currentMemory?.id || `memory_${Date.now()}`,
        photoUrl: finalPhotoUrl,
        frameId: selectedFrameId,
        caption: captionInput.trim() || undefined,
      })

      setCurrentMemory(saved)
      setPreviewFile(null)
      setPreviewUrl(finalPhotoUrl)
      setStatusMessage({ type: 'success', text: 'Family memory frame saved to sanctuary!' })
      if (isModal && onClose) {
        setTimeout(() => onClose(), 1200)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save family memory'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to remove this family photo?')) return
    setIsSaving(true)
    try {
      await deleteFamilyMemory()
      setCurrentMemory(null)
      setPreviewUrl(null)
      setPreviewFile(null)
      setCaptionInput('')
      setStatusMessage({ type: 'success', text: 'Family memory photo removed' })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to remove photo'
      setStatusMessage({ type: 'error', text: msg })
    } finally {
      setIsSaving(false)
    }
  }

  const activeFrame = PHOTO_FRAMES.find((f) => f.id === selectedFrameId) || PHOTO_FRAMES[0]

  const content = (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-[#DDF2E8] flex items-center justify-center shadow-md">
            <Heart className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                Family Memory Photo Studio
              </h2>
              <span className="text-[10px] font-bold text-[#237C70] bg-[#DDF2E8] dark:bg-[#193833] px-2 py-0.5 rounded-full border border-[#237C70]/20">
                8 Gen-Z Frames
              </span>
            </div>
            <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
              Personalize your family sanctuary with framed memories and custom archival captions
            </p>
          </div>
        </div>

        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Status banner */}
      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs flex items-center gap-2 border ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 text-rose-800 dark:text-rose-300'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Live Frame Preview */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="w-full max-w-sm flex flex-col items-center">
            {previewUrl ? (
              <div className={`w-full transition-all duration-300 ${activeFrame.containerClasses}`}>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={captionInput || 'Family memory portrait'}
                    className={`h-full w-full ${activeFrame.imageClasses}`}
                  />
                </div>
                {captionInput && (
                  <p className={activeFrame.captionClasses}>{captionInput}</p>
                )}
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-[#237C70]/40 bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:border-[#237C70] hover:bg-[#DDF2E8]/20 transition-all group"
              >
                <div className="h-12 w-12 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Camera className="h-6 w-6" />
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  Upload Your Family Photo
                </h3>
                <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-xs">
                  Choose a favorite family memory portrait (JPG, PNG or WEBP up to 5 MB)
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] underline">
                  <Upload className="h-3.5 w-3.5" /> Select Photo
                </span>
              </div>
            )}

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Photo Action Buttons */}
            {previewUrl && (
              <div className="flex items-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] hover:underline"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>Change Photo</span>
                </button>

                <span className="text-[#697873]">•</span>

                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Frame Picker & Caption Form */}
        <div className="lg:col-span-6 space-y-5">
          {/* Caption Input */}
          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              Memory Caption (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Diwalii Gathering, November 2026"
              maxLength={80}
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
            />
            <p className="text-[10px] text-[#697873] dark:text-[#8FA69F] mt-1">
              Displayed inside polaroid or editorial frame matting
            </p>
          </div>

          {/* Interactive Frame Picker */}
          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-2">
              Select Archival Frame Design
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              {PHOTO_FRAMES.map((frame) => {
                const isSelected = selectedFrameId === frame.id
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setSelectedFrameId(frame.id)}
                    className={`flex flex-col text-left p-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'border-[#237C70] bg-[#DDF2E8]/40 dark:bg-[#193833]/70 ring-2 ring-[#237C70]/30 shadow-sm'
                        : 'border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] hover:bg-[#EEF4EF]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                        {frame.name}
                      </span>
                      {isSelected && (
                        <div className="h-4 w-4 rounded-full bg-[#237C70] text-white flex items-center justify-center shrink-0">
                          <Check className="h-2.5 w-2.5" />
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-[#697873] dark:text-[#8FA69F] line-clamp-2">
                      {frame.description}
                    </span>
                    <span className="mt-2 text-[9px] font-bold text-[#237C70] dark:text-[#38A394] uppercase tracking-wider">
                      {frame.badgeLabel}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Save Button */}
          <div className="pt-2 flex items-center justify-end gap-3">
            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#E3EAE5] dark:border-white/10 px-5 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !previewUrl}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] px-6 py-2.5 text-xs font-bold text-white shadow-card transition-all disabled:opacity-50 active:scale-[0.98]"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Frame...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Save Family Memory Frame</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
        <div className="w-full max-w-3xl rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 shadow-card-elevated my-6">
          {content}
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 shadow-card">
      {content}
    </div>
  )
}
