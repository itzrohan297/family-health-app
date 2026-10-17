'use client'

import { useState, useRef } from 'react'
import { Upload, FileUp, X, Sparkles, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react'
import { FamilyMember, MedicalReport } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'
import { uploadHealthReport } from '@/lib/services/reports'

interface UploadButtonProps {
  members: FamilyMember[]
  defaultMemberId?: string
  onReportUploaded?: (report: MedicalReport) => void
  variant?: 'primary' | 'card'
}

export function UploadButton({
  members,
  defaultMemberId,
  onReportUploaded,
  variant = 'primary',
}: UploadButtonProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [userSelectedMemberId, setUserSelectedMemberId] = useState<string>('')
  const activeMemberId = userSelectedMemberId || defaultMemberId || members[0]?.id || ''
  const [reportTitle, setReportTitle] = useState('')
  const [category, setCategory] = useState<MedicalReport['category']>('General')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null)
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setSelectedFile(file)
      if (!reportTitle) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
        const formattedName = nameWithoutExt.replace(/[-_]/g, ' ')
        setReportTitle(formattedName.charAt(0).toUpperCase() + formattedName.slice(1))
      }
    }
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) {
      setErrorMsg(t('modal.selectFile', 'Please select a file to upload'))
      return
    }
    if (!activeMemberId) {
      setErrorMsg(t('modal.selectMember', 'Please select a family member'))
      return
    }

    try {
      setIsProcessing(true)
      setErrorMsg(null)

      const createdReport = await uploadHealthReport({
        file: selectedFile,
        memberId: activeMemberId,
        reportTitle: reportTitle || selectedFile.name,
        category,
      })

      setIsSuccess(true)
      onReportUploaded?.(createdReport)

      setTimeout(() => {
        setIsSuccess(false)
        setIsOpen(false)
        setSelectedFile(null)
        setReportTitle('')
      }, 1200)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      console.error('Error uploading medical document:', err)
      setErrorMsg(msg)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <>
      {variant === 'primary' ? (
        <button
          type="button"
          onClick={() => {
            setErrorMsg(null)
            setIsOpen(true)
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#123F3A] to-[#237C70] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-[#123F3A]/20 hover:from-[#123F3A] hover:to-[#1f6d63] transition-all active:scale-[0.98]"
        >
          <Upload className="h-4 w-4 text-[#DDF2E8]" />
          <span>{t('banner.uploadReport', 'Upload Medical Report')}</span>
        </button>
      ) : (
        <div
          onClick={() => {
            setErrorMsg(null)
            setIsOpen(true)
          }}
          className="group flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 p-6 text-center hover:border-[#237C70] hover:bg-[#DDF2E8]/20 transition-all cursor-pointer card-hover-lift"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] group-hover:scale-105 transition-transform">
            <FileUp className="h-6 w-6" />
          </div>
          <h4 className="mt-3 font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm">
            {t('quickActions.uploadTitle', 'Upload Medical Report')}
          </h4>
          <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F] max-w-xs">
            {t('quickActions.uploadSubtitle', 'Upload PDF, JPG or PNG blood test, prescription or scan')}
          </p>
        </div>
      )}

      {/* Upload Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
                  <Upload className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                  {t('modal.uploadTitle', 'Upload Medical Report')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isSuccess ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#237C70] animate-bounce" />
                <h4 className="mt-3 font-bold text-[#123F3A] dark:text-[#EEF4EF] text-base">
                  {t('modal.successTitle', 'Document Uploaded Successfully!')}
                </h4>
                <p className="mt-1 text-xs text-[#697873] dark:text-[#8FA69F]">
                  {t('modal.successSubtitle', 'Added to family health records.')}
                </p>
              </div>
            ) : (
              <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
                {errorMsg && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* File Dropzone */}
                <div>
                  <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                    {t('modal.selectFile', 'Select PDF, Image or Scan')}
                  </label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] p-5 text-center hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] transition-colors cursor-pointer"
                  >
                    <FileUp className="h-8 w-8 text-[#237C70] mb-1" />
                    <span className="text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF]">
                      {selectedFile ? selectedFile.name : t('modal.selectFile', 'Click to select document file')}
                    </span>
                    <span className="text-[10px] text-[#697873] dark:text-[#8FA69F] mt-0.5">
                      {t('modal.uploadSubtitle', 'Supports PDF, PNG, JPG (up to 10MB)')}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </div>
                </div>

                {/* Report Title */}
                <div>
                  <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                    {t('modal.reportTitle', 'Report Title')}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Annual Blood Panel 2026"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none"
                  />
                </div>

                {/* Family Member Select */}
                <div>
                  <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                    {t('modal.selectMember', 'Family Member')}
                  </label>
                  <select
                    value={activeMemberId}
                    onChange={(e) => setUserSelectedMemberId(e.target.value)}
                    className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
                  >
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.relationship})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Category Select */}
                <div>
                  <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                    {t('categories.all', 'Category')}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MedicalReport['category'])}
                    className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
                  >
                    <option value="General">{t('categories.general', 'General / Medical Document')}</option>
                    <option value="Blood Test">{t('categories.bloodTest', 'Blood Test')}</option>
                    <option value="X-Ray / Imaging">{t('categories.xray', 'X-Ray / Imaging')}</option>
                    <option value="Prescription">{t('categories.prescription', 'Prescription')}</option>
                    <option value="ECG / Cardiology">{t('categories.ecg', 'ECG / Cardiology')}</option>
                    <option value="Lab Result">{t('categories.labResult', 'Lab Result')}</option>
                  </select>
                </div>

                {/* AI Note Banner */}
                <div className="rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] p-3 text-xs text-[#123F3A] dark:text-[#DDF2E8] flex items-center gap-2 border border-[#237C70]/20">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#237C70] dark:text-[#38A394]" />
                  <span>
                    {t(
                      'modal.aiProcessingPending',
                      'Document will be securely uploaded. OCR & AI extraction will process in the next phase.'
                    )}
                  </span>
                </div>

                {/* Submit buttons */}
                <div className="flex justify-end gap-2 border-t border-[#E3EAE5] dark:border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl border border-[#E3EAE5] dark:border-white/10 px-3.5 py-2 text-xs font-medium text-[#697873] hover:bg-[#EEF4EF]"
                  >
                    {t('modal.cancel', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={isProcessing || !selectedFile || !reportTitle}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#237C70] hover:bg-[#123F3A] px-4 py-2 text-xs font-bold text-white shadow-sm transition-all disabled:opacity-50"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>{t('modal.uploading', 'Uploading File...')}</span>
                      </>
                    ) : (
                      t('modal.submitUpload', 'Upload Document')
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
