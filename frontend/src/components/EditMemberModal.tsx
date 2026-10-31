'use client'

import React, { useState, useRef } from 'react'
import { Pencil, X, Save, AlertCircle, RefreshCw, Camera, Check } from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'
import { validateUsernameFormat, uploadMemberAvatar } from '@/lib/services/family-members'

interface EditMemberModalProps {
  member: FamilyMember | null
  isOpen: boolean
  onClose: () => void
  onSave: (id: string, payload: {
    name: string
    relation: string
    dateOfBirth?: string
    bloodGroup: FamilyMember['bloodGroup']
    allergies?: string
    username?: string | null
    avatarUrl?: string | null
  }) => Promise<void>
}

export function EditMemberModal({ member, isOpen, onClose, onSave }: EditMemberModalProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(member?.name || '')
  const [username, setUsername] = useState(member?.username || '')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [relation, setRelation] = useState<FamilyMember['relationship']>(member?.relationship || 'Child')
  const [dateOfBirth, setDateOfBirth] = useState(member?.dateOfBirth || '')
  const [bloodGroup, setBloodGroup] = useState<FamilyMember['bloodGroup']>(member?.bloodGroup || 'O+')
  const [allergiesInput, setAllergiesInput] = useState(
    member?.allergies ? (Array.isArray(member.allergies) ? member.allergies.join(', ') : member.allergies) : ''
  )
  const [avatarPreview, setAvatarPreview] = useState<string | null>(member?.avatarUrl || null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Synchronize state when selected member changes
  const [prevMemberId, setPrevMemberId] = useState<string | null>(null)
  if (member && member.id !== prevMemberId) {
    setPrevMemberId(member.id)
    setName(member.name || '')
    setUsername(member.username || '')
    setUsernameError(null)
    setRelation(member.relationship || 'Child')
    setDateOfBirth(member.dateOfBirth || '')
    setBloodGroup(member.bloodGroup || 'O+')
    setAllergiesInput(
      member.allergies ? (Array.isArray(member.allergies) ? member.allergies.join(', ') : member.allergies) : ''
    )
    setAvatarPreview(member.avatarUrl || null)
    setAvatarFile(null)
    setErrorMessage(null)
  }

  if (!isOpen || !member) return null

  const handleUsernameChange = (val: string) => {
    // Strip leading @ if user pasted it
    const clean = val.replace(/^@+/, '')
    setUsername(clean)
    if (clean.length > 0) {
      const check = validateUsernameFormat(clean)
      setUsernameError(check.valid ? null : check.error || 'Invalid format')
    } else {
      setUsernameError(null)
    }
  }

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage('Avatar image size must be under 2 MB')
      return
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || ''
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) {
      setErrorMessage('Please choose a valid JPG, PNG, or WEBP image')
      return
    }

    setAvatarFile(file)
    const previewUrl = URL.createObjectURL(file)
    setAvatarPreview(previewUrl)
    setErrorMessage(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    if (username.trim()) {
      const check = validateUsernameFormat(username.trim())
      if (!check.valid) {
        setUsernameError(check.error || 'Invalid username')
        return
      }
    }

    setIsSaving(true)
    setErrorMessage(null)

    try {
      let uploadedAvatarUrl = member.avatarUrl || null

      if (avatarFile) {
        try {
          uploadedAvatarUrl = await uploadMemberAvatar(member.id, avatarFile)
        } catch (uploadErr) {
          console.warn('Avatar upload failed, continuing with metadata update:', uploadErr)
        }
      }

      await onSave(member.id, {
        name: name.trim(),
        relation,
        dateOfBirth: dateOfBirth || undefined,
        bloodGroup,
        allergies: allergiesInput.trim() || undefined,
        username: username.trim() || null,
        avatarUrl: uploadedAvatarUrl,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update member profile'
      setErrorMessage(msg)
    } finally {
      setIsSaving(false)
    }
  }

  const initials = member.name
    ? member.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'FM'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card-elevated my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
              <Pencil className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                {t('modal.editMemberTitle', 'Edit Family Member')}
              </h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                Personalize health baseline & profile identity for {member.name}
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

        {/* Error Banner */}
        {errorMessage && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Avatar photo upload section */}
          <div className="p-3.5 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6]/80 dark:bg-[#0D1C1A]/50 flex items-center gap-4">
            <div className="relative group shrink-0">
              <div className="h-16 w-16 rounded-2xl overflow-hidden bg-gradient-to-tr from-[#123F3A] to-[#237C70] text-[#DDF2E8] font-bold text-lg flex items-center justify-center shadow-md">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreview}
                    alt={member.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/40 text-white rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                title="Change Avatar"
              >
                <Camera className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">Profile Avatar</span>
                {avatarFile && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md">
                    <Check className="h-3 w-3" /> New image selected
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#697873] dark:text-[#8FA69F] mt-0.5">
                Upload JPG, PNG or WEBP (max 2 MB). Stored securely in private health cloud.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleAvatarFileSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#237C70] dark:text-[#38A394] hover:underline"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{avatarPreview ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
                {avatarPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarPreview(null)
                      setAvatarFile(null)
                    }}
                    className="text-xs text-rose-600 hover:underline ml-2"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Full Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.fullName', 'Full Name')} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                Unique Handle / Username
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#697873] dark:text-[#8FA69F]">
                  @
                </span>
                <input
                  type="text"
                  placeholder="e.g. rohan_01"
                  value={username}
                  onChange={(e) => handleUsernameChange(e.target.value)}
                  className={`w-full rounded-xl border ${
                    usernameError ? 'border-rose-400 bg-rose-50/20' : 'border-[#E3EAE5] dark:border-white/10'
                  } bg-[#FAF9F6] dark:bg-[#0D1C1A] pl-7 pr-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none`}
                />
              </div>
              {usernameError ? (
                <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1">{usernameError}</p>
              ) : (
                <p className="text-[10px] text-[#697873] dark:text-[#8FA69F] mt-1">
                  3–30 chars (letters, numbers, underscores)
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.relationship', 'Relationship')} *
              </label>
              <select
                value={relation}
                onChange={(e) => setRelation(e.target.value as FamilyMember['relationship'])}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
              >
                <option value="Self">{t('relationships.self', 'Self')}</option>
                <option value="Spouse">{t('relationships.spouse', 'Spouse')}</option>
                <option value="Child">{t('relationships.child', 'Child')}</option>
                <option value="Parent">{t('relationships.parent', 'Parent')}</option>
                <option value="Grandparent">{t('relationships.grandparent', 'Grandparent')}</option>
                <option value="Other">{t('relationships.other', 'Other')}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.bloodGroup', 'Blood Group')}
              </label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value as FamilyMember['bloodGroup'])}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
              >
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              {t('modal.dob', 'Date of Birth')}
            </label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              Known Medical Allergies
            </label>
            <input
              type="text"
              placeholder="e.g. Penicillin, Peanuts (leave empty if none)"
              value={allergiesInput}
              onChange={(e) => setAllergiesInput(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-[#E3EAE5] dark:border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-full border border-[#E3EAE5] dark:border-white/10 px-5 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
            >
              {t('modal.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim() || Boolean(usernameError)}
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
                  <span>{t('modal.saveChanges', 'Save Changes')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
