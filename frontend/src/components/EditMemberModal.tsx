'use client'

import React, { useState } from 'react'
import { Pencil, X, Save, AlertCircle, RefreshCw } from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'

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
  }) => Promise<void>
}

export function EditMemberModal({ member, isOpen, onClose, onSave }: EditMemberModalProps) {
  const { t } = useTranslation()
  const [name, setName] = useState(member?.name || '')
  const [relation, setRelation] = useState<FamilyMember['relationship']>(member?.relationship || 'Child')
  const [dateOfBirth, setDateOfBirth] = useState(member?.dateOfBirth || '')
  const [bloodGroup, setBloodGroup] = useState<FamilyMember['bloodGroup']>(member?.bloodGroup || 'O+')
  const [allergiesInput, setAllergiesInput] = useState(
    member?.allergies ? (Array.isArray(member.allergies) ? member.allergies.join(', ') : member.allergies) : ''
  )
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Synchronize state when selected member changes
  const [prevMemberId, setPrevMemberId] = useState<string | null>(null)
  if (member && member.id !== prevMemberId) {
    setPrevMemberId(member.id)
    setName(member.name || '')
    setRelation(member.relationship || 'Child')
    setDateOfBirth(member.dateOfBirth || '')
    setBloodGroup(member.bloodGroup || 'O+')
    setAllergiesInput(
      member.allergies ? (Array.isArray(member.allergies) ? member.allergies.join(', ') : member.allergies) : ''
    )
    setErrorMessage(null)
  }

  if (!isOpen || !member) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) return

    setIsSaving(true)
    setErrorMessage(null)

    try {
      await onSave(member.id, {
        name,
        relation,
        dateOfBirth: dateOfBirth || undefined,
        bloodGroup,
        allergies: allergiesInput.trim() || undefined,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update member profile'
      setErrorMessage(msg)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-2xl">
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
                Update profile details for {member.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]"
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
              className="rounded-xl border border-[#E3EAE5] dark:border-white/10 px-4 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF]"
            >
              {t('modal.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving || !name.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#237C70] hover:bg-[#123F3A] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving Changes...</span>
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
