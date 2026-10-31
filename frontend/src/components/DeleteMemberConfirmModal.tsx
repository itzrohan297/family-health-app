'use client'

import { useState } from 'react'
import { AlertTriangle, Trash2, X, RefreshCw } from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'

interface DeleteMemberConfirmModalProps {
  member: FamilyMember | null
  isOpen: boolean
  onClose: () => void
  onConfirmDelete: (id: string) => Promise<void>
}

export function DeleteMemberConfirmModal({
  member,
  isOpen,
  onClose,
  onConfirmDelete,
}: DeleteMemberConfirmModalProps) {
  const { t } = useTranslation()
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  if (!isOpen || !member) return null

  const handleDelete = async () => {
    setIsDeleting(true)
    setErrorMessage(null)

    try {
      await onConfirmDelete(member.id)
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete family member'
      setErrorMessage(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md rounded-2xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-[#122825] p-6 sm:p-7 shadow-card-elevated space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-[#DC2626]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                {t('modal.confirmDeleteTitle', 'Delete Family Member')}
              </h3>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                {member.name} ({member.relationship})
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
          <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300">
            {errorMessage}
          </div>
        )}

        {/* Body Confirmation */}
        <p className="text-xs sm:text-sm text-[#263633] dark:text-[#EEF4EF]/90 leading-relaxed">
          {t(
            'modal.confirmDeleteMessage',
            'Are you sure you want to remove this family member? Their associated medical records and history will remain archived under your account.'
          )}
        </p>

        {/* Actions */}
        <div className="flex justify-end gap-2.5 border-t border-[#E3EAE5] dark:border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="rounded-full border border-[#E3EAE5] dark:border-white/10 px-5 py-2 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] active:scale-[0.98] transition-colors"
          >
            {t('modal.cancel', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] hover:bg-red-700 px-5 py-2 text-xs font-bold text-white shadow-card active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {isDeleting ? (
              <>
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                <span>Deleting Profile...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('modal.confirmDelete', 'Delete Member')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
