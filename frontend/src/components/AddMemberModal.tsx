'use client'

import { useState } from 'react'
import { UserPlus, X, AlertCircle, RefreshCw } from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'
import { validateUsernameFormat } from '@/lib/services/family-members'

interface AddMemberModalProps {
  isOpen: boolean
  onClose: () => void
  onAddMember: (data: {
    name: string
    relation: string
    dateOfBirth?: string
    bloodGroup?: FamilyMember['bloodGroup']
    allergies?: string
    username?: string
  }) => Promise<void>
}

export function AddMemberModal({ isOpen, onClose, onAddMember }: AddMemberModalProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [usernameError, setUsernameError] = useState<string | null>(null)
  const [relationship, setRelationship] = useState<FamilyMember['relationship']>('Child')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [bloodGroup, setBloodGroup] = useState<FamilyMember['bloodGroup']>('O+')
  const [allergiesInput, setAllergiesInput] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (!isOpen) return null

  const handleUsernameChange = (val: string) => {
    const clean = val.replace(/^@+/, '')
    setUsername(clean)
    if (clean.length > 0) {
      const check = validateUsernameFormat(clean)
      setUsernameError(check.valid ? null : check.error || 'Invalid handle')
    } else {
      setUsernameError(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    if (username.trim()) {
      const check = validateUsernameFormat(username.trim())
      if (!check.valid) {
        setUsernameError(check.error || 'Invalid handle')
        return
      }
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await onAddMember({
        name: name.trim(),
        relation: relationship,
        dateOfBirth: dateOfBirth || undefined,
        bloodGroup,
        allergies: allergiesInput.trim() || undefined,
        username: username.trim() || undefined,
      })

      // Reset & Close on success
      setName('')
      setUsername('')
      setUsernameError(null)
      setDateOfBirth('')
      setAllergiesInput('')
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to add family member'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card-elevated my-6">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                {t('modal.addMemberTitle', 'Add Family Member')}
              </h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {t('modal.addMemberSubtitle', 'Add profile to family health sanctuary')}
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
          {/* Full Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.fullName', 'Full Name')} *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Maya Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                Username / Handle (optional)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#697873] dark:text-[#8FA69F]">
                  @
                </span>
                <input
                  type="text"
                  placeholder="e.g. maya_s"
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
                  Letters, numbers, underscores (3–30)
                </p>
              )}
            </div>
          </div>

          {/* Relationship & Blood Group */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.relationship', 'Relationship')} *
              </label>
              <select
                value={relationship}
                onChange={(e) => setRelationship(e.target.value as FamilyMember['relationship'])}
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

          {/* Date of Birth */}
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

          {/* Known Allergies */}
          <div>
            <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
              Known Medical Allergies
            </label>
            <input
              type="text"
              placeholder="e.g. Penicillin, Peanuts, Sulfa (leave empty if none)"
              value={allergiesInput}
              onChange={(e) => setAllergiesInput(e.target.value)}
              className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
            />
          </div>

          {/* Modal Actions */}
          <div className="flex justify-end gap-2.5 border-t border-[#E3EAE5] dark:border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-full border border-[#E3EAE5] dark:border-white/10 px-5 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
            >
              {t('modal.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || Boolean(usernameError)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] px-5 py-2 text-xs font-bold text-white shadow-card active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Profile...</span>
                </>
              ) : (
                <span>{t('modal.save', 'Save Member Profile')}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
