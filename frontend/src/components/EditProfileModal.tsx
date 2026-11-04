'use client'

import React, { useState, useRef, useEffect } from 'react'
import {
  User,
  X,
  Camera,
  Check,
  RefreshCw,
  AlertCircle,
  Save,
} from 'lucide-react'
import {
  UserProfile,
  BUILT_IN_AVATARS,
  updateUserProfile,
  uploadUserAvatar,
  removeUserAvatar,
} from '@/lib/services/user-profile'

interface EditProfileModalProps {
  isOpen: boolean
  onClose: () => void
  initialProfile?: UserProfile | null
  onProfileSaved?: (profile: UserProfile) => void
}

export function EditProfileModal({
  isOpen,
  onClose,
  initialProfile,
  onProfileSaved,
}: EditProfileModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [displayName, setDisplayName] = useState(initialProfile?.displayName || '')
  const [fullName, setFullName] = useState(initialProfile?.fullName || '')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialProfile?.avatarUrl || null)
  const [avatarChoice, setAvatarChoice] = useState<string | null>(initialProfile?.avatarChoice || null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialProfile?.avatarUrl || null)

  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (initialProfile) {
      setDisplayName(initialProfile.displayName || '')
      setFullName(initialProfile.fullName || '')
      setAvatarUrl(initialProfile.avatarUrl || null)
      setAvatarChoice(initialProfile.avatarChoice || null)
      setPreviewUrl(initialProfile.avatarUrl || null)
      setSelectedFile(null)
      setErrorMessage(null)
    }
  }, [initialProfile, isOpen])

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('Avatar image size must be smaller than 5 MB')
      return
    }

    const ext = (file.name.split('.').pop() || '').toLowerCase()
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      setErrorMessage('Please select a JPG, PNG, or WEBP image')
      return
    }

    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setAvatarChoice(null)
    setErrorMessage(null)
  }

  const handleSelectBuiltIn = (avatarId: string) => {
    setAvatarChoice(avatarId)
    setSelectedFile(null)
    setPreviewUrl(null)
    setAvatarUrl(null)
  }

  const handleRemovePhoto = async () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setAvatarUrl(null)
    setAvatarChoice(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!displayName.trim()) {
      setErrorMessage('Please provide a display name')
      return
    }

    setIsSaving(true)
    setErrorMessage(null)

    try {
      let finalAvatarUrl = avatarUrl

      if (selectedFile) {
        finalAvatarUrl = await uploadUserAvatar(selectedFile)
      } else if (!previewUrl && !avatarChoice) {
        await removeUserAvatar()
        finalAvatarUrl = null
      }

      const updated = await updateUserProfile({
        displayName: displayName.trim(),
        fullName: fullName.trim() || undefined,
        avatarUrl: finalAvatarUrl,
        avatarChoice: avatarChoice || null,
      })

      if (onProfileSaved) {
        onProfileSaved(updated)
      }
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile'
      setErrorMessage(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const selectedBuiltIn = BUILT_IN_AVATARS.find((a) => a.id === avatarChoice)
  const initial = displayName.trim() ? displayName.trim().charAt(0).toUpperCase() : 'U'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card-elevated my-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                Edit Personal Profile
              </h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                Update your display identity and sanctuary profile photo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A] active:scale-[0.98] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Avatar Preview & Upload Area */}
          <div className="p-3.5 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6]/80 dark:bg-[#0D1C1A]/50 flex items-center gap-4">
            <div className="relative group shrink-0">
              <div className="h-16 w-16 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-[#DDF2E8] font-bold text-xl flex items-center justify-center shadow-md">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={displayName || 'User profile'}
                    className="h-full w-full object-cover"
                  />
                ) : selectedBuiltIn ? (
                  <span className="text-2xl">{selectedBuiltIn.symbol}</span>
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/40 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                title="Change Photo"
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                  Sanctuary Avatar
                </span>
                {selectedFile && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                    <Check className="h-3 w-3" /> New photo
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-0.5">
                Upload JPG/PNG/WEBP (max 5 MB) from laptop or mobile camera, or choose an illustrated avatar.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] dark:text-[#38A394] hover:underline"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{previewUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {(previewUrl || avatarChoice) && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="text-xs text-rose-600 hover:underline ml-2"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Built-in Avatars Palette */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#697873] dark:text-[#8FA69F] mb-1.5">
              Or Choose Built-in Healthcare Avatar
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {BUILT_IN_AVATARS.map((avatar) => {
                const isSelected = avatarChoice === avatar.id && !previewUrl
                return (
                  <button
                    key={avatar.id}
                    type="button"
                    onClick={() => handleSelectBuiltIn(avatar.id)}
                    className={`flex flex-col items-center justify-center p-2 rounded-2xl border transition-all text-center ${
                      isSelected
                        ? 'border-[#237C70] bg-[#DDF2E8] dark:bg-[#193833] ring-2 ring-[#237C70]/30 shadow-sm'
                        : 'border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] hover:bg-[#EEF4EF]'
                    }`}
                    title={avatar.label}
                  >
                    <span className="text-xl">{avatar.symbol}</span>
                    <span className="text-[9px] font-medium text-[#123F3A] dark:text-[#EEF4EF] mt-1 truncate max-w-full">
                      {avatar.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Display Name Input */}
          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              Display Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Rohan Sharma"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
            />
            <p className="text-[10px] text-[#697873] dark:text-[#8FA69F] mt-1">
              Shown in the dashboard greeting, navigation bar, and family logs.
            </p>
          </div>

          {/* Full Name Input */}
          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              Full Legal Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Rohan R. Sharma"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2.5 border-t border-[#E3EAE5] dark:border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-full border border-[#E3EAE5] dark:border-white/10 px-5 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !displayName.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] px-5 py-2 text-xs font-bold text-white shadow-card active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
