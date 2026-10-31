'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  UploadCloud,
  FileText,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  X,
  FileUp,
} from 'lucide-react'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { uploadHealthReport } from '@/lib/services/reports'
import { extractStructuredDataFromText } from '@/lib/services/document-analysis'
import { createWorker } from 'tesseract.js'
import { FamilyMember, MedicalReport } from '@/lib/mock-data'

export default function DocumentUploadPage() {
  const router = useRouter()
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [reportTitle, setReportTitle] = useState('')
  const [category, setCategory] = useState<MedicalReport['category']>('General')
  const [isUploading, setIsUploading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    async function loadInitial() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
        const family = await fetchFamilyMembers()
        setMembers(family)
        if (family.length > 0) {
          setSelectedMemberId(family[0].id)
        }
      }
    }
    loadInitial()
  }, [])

  const handleFile = (file: File) => {
    setErrorMsg(null)
    setSelectedFile(file)
    if (!reportTitle) {
      const nameWithoutExt = file.name.replace(/\.[^/.]+$/, '')
      const formattedName = nameWithoutExt.replace(/[-_]/g, ' ')
      setReportTitle(formattedName.charAt(0).toUpperCase() + formattedName.slice(1))
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) {
      setErrorMsg('Please select a PDF or image medical report to upload.')
      return
    }
    if (!selectedMemberId) {
      setErrorMsg('Please select a family member for this record.')
      return
    }

    try {
      setIsUploading(true)
      setErrorMsg(null)

      let extractedRawText: string | undefined
      let extractedAiSummary: Record<string, unknown> | undefined

      if (selectedFile.type.startsWith('image/')) {
        try {
          const worker = await createWorker('eng')
          const imgUrl = URL.createObjectURL(selectedFile)
          const ocrRes = await worker.recognize(imgUrl)
          URL.revokeObjectURL(imgUrl)
          await worker.terminate()

          extractedRawText = ocrRes.data.text || ''
          if (extractedRawText) {
            const analysis = extractStructuredDataFromText(extractedRawText, reportTitle || selectedFile.name)
            extractedAiSummary = {
              summary: analysis.summary,
              document_type: analysis.documentType,
              patient_info: {
                patient_name: analysis.patientName,
                doctor_name: analysis.doctorName,
                hospital_name: analysis.hospitalName,
                document_date: analysis.documentDate,
              },
              tests: analysis.tests,
              medicines: analysis.medicines,
              vitals: analysis.vitals,
              plain_language_explanation: analysis.plainLanguageExplanation,
              key_questions: analysis.keyQuestionsForDoctor,
              abnormal_summary: analysis.abnormalSummary,
              processed_at: new Date().toISOString(),
            }
          }
        } catch (ocrErr) {
          console.warn('Notice: Background upload OCR notice:', ocrErr)
        }
      }

      const created = await uploadHealthReport({
        file: selectedFile,
        memberId: selectedMemberId,
        reportTitle: reportTitle || selectedFile.name,
        category,
        rawText: extractedRawText,
        aiSummary: extractedAiSummary,
      })

      setIsSuccess(true)
      setTimeout(() => {
        router.push(`/dashboard/documents/${created.id}`)
      }, 1500)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed'
      console.error('Error in document upload:', err)
      setErrorMsg(msg)
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#263633] dark:text-[#EEF4EF] flex flex-col font-sans">
      <DashboardHeader userEmail={userEmail} />

      <main className="flex-1 mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-[#697873] dark:text-[#8FA69F]">
          <Link href="/dashboard" className="hover:text-[#237C70] transition-colors flex items-center gap-1">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Overview</span>
          </Link>
          <span>/</span>
          <Link href="/dashboard/documents" className="hover:text-[#237C70] transition-colors">
            Medical Reports
          </Link>
          <span>/</span>
          <span className="font-semibold text-[#123F3A] dark:text-[#EEF4EF]">Upload New Document</span>
        </div>

        {/* Page Title Card */}
        <div className="rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 sm:p-8 shadow-card space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#DDF2E8] dark:bg-[#193833] px-3 py-1 text-xs font-bold text-[#123F3A] dark:text-[#DDF2E8]">
            <Sparkles className="h-3.5 w-3.5 text-[#237C70]" />
            <span>AI Clinical Extraction Pipeline</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#123F3A] dark:text-[#EEF4EF]">
            Upload Medical Report
          </h1>
          <p className="text-xs sm:text-sm text-[#697873] dark:text-[#8FA69F] max-w-2xl leading-relaxed">
            Upload diagnostic blood tests, lab results, prescriptions, or imaging reports. Documents are stored in your private AES-256 vault and processed with OCR and clinical AI entity extraction.
          </p>
        </div>

        {/* Upload Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`rounded-2xl border-2 border-dashed p-8 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-[#237C70] bg-[#DDF2E8]/40 dark:bg-[#193833]/40'
                : selectedFile
                ? 'border-[#237C70] bg-white dark:bg-[#122825] shadow-card'
                : 'border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] hover:border-[#237C70]/60 hover:bg-[#EEF4EF]/50 shadow-card'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={handleFileChange}
              className="hidden"
            />

            {selectedFile ? (
              <div className="space-y-3">
                <div className="h-14 w-14 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394] flex items-center justify-center mx-auto shadow-sm">
                  <FileText className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">{selectedFile.name}</p>
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for AI extraction
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedFile(null)
                    setReportTitle('')
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors active:scale-[0.98]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Choose a different file</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="h-14 w-14 rounded-2xl bg-[#EEF4EF] dark:bg-[#16332E] text-[#237C70] flex items-center justify-center mx-auto">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                    Click to select or drag and drop medical report
                  </p>
                  <p className="text-xs text-[#697873] dark:text-[#8FA69F] mt-1">
                    Supports PDF, PNG, JPG files up to 10MB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Metadata Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-card">
            {/* Family Member Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">Family Member</label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                required
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-xs font-medium text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship})
                  </option>
                ))}
              </select>
            </div>

            {/* Category Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">Report Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MedicalReport['category'])}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-xs font-medium text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
              >
                <option value="Blood Test">Blood Test</option>
                <option value="Lab Result">Lab Result</option>
                <option value="Prescription">Prescription</option>
                <option value="X-Ray / Imaging">X-Ray / Imaging</option>
                <option value="ECG / Cardiology">ECG / Cardiology</option>
                <option value="General">General Medical Document</option>
              </select>
            </div>

            {/* Document Title */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF]">Report Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                placeholder="e.g. Complete Blood Count (CBC)"
                required
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-xs font-medium text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
              />
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/80 p-4 flex items-center gap-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {isSuccess && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 flex items-center gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Upload successful! Redirecting to clinical verification viewer...</span>
            </div>
          )}

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/dashboard/documents"
              className="rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] px-5 py-2.5 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={isUploading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-full bg-[#123F3A] hover:bg-[#0c2e2a] px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-card active:scale-[0.98] transition-all disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Pipeline...</span>
                </>
              ) : (
                <>
                  <FileUp className="h-4 w-4 text-[#DDF2E8]" />
                  <span>Upload &amp; Analyze</span>
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
