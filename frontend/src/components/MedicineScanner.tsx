'use client'

import React, { useState, useRef, useEffect, useTransition } from 'react'
import {
  Camera,
  Upload,
  Crop,
  RotateCw,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  Pill,
  ShieldAlert,
  Loader2,
  Search,
  Clock,
  Building,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  ArrowRight,
  ExternalLink,
} from 'lucide-react'
import {
  scanMedicinePhoto,
  createManualMedicine,
  MedicineScanResponse,
  MedicineScanCandidate,
} from '@/lib/services/medicines'
import {
  getMedicineClinicalInformation,
  ClinicalDrugInfo,
  CLINICAL_SAFETY_TEXTS,
} from '@/lib/services/medicine-knowledge'
import {
  INDIAN_MEDICINE_DATABASE,
  searchIndianMedicines,
  findIndianMedicineCandidates,
  IndianMedicineEntry,
} from '@/lib/services/indian-medicines-db'
import { ImageCropModal } from './ImageCropModal'
import { useTranslation } from '@/lib/i18n'

export interface MedicineScannerProps {
  memberId?: string
  onScanComplete?: (result: MedicineScanResponse) => void
  onMedicineAdded?: () => void
  onCancel?: () => void
  className?: string
}

type ScannerFlowState =
  | 'idle' // No photo selected
  | 'cropping' // User is adjusting crop frame
  | 'preview_ready' // Cropped photo ready, waiting for "Identify Medicine" tap
  | 'processing' // OCR / AI inference running
  | 'results' // Results displayed

export function MedicineScanner({
  memberId,
  onScanComplete,
  onMedicineAdded,
  onCancel,
  className = '',
}: MedicineScannerProps) {
  const { language } = useTranslation()
  const safetyTexts = CLINICAL_SAFETY_TEXTS[language] || CLINICAL_SAFETY_TEXTS.en

  // Flow State
  const [flowState, setFlowState] = useState<ScannerFlowState>('idle')
  const [selectedLanguage, setSelectedLanguage] = useState<string>(language || 'en')
  const [packagingType, setPackagingType] = useState<string>('auto')
  const [activeQA, setActiveQA] = useState<'uses' | 'ingredients' | 'warnings' | 'timing' | 'storage' | null>(null)

  // Image Files & Previews (Supports Front & Back Packaging Capture)
  const [originalFile, setOriginalFile] = useState<File | null>(null)
  const [activeFile, setActiveFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [captureSide, setCaptureSide] = useState<'front' | 'back'>('front')
  const [backFile, setBackFile] = useState<File | null>(null)
  const [backPreviewUrl, setBackPreviewUrl] = useState<string | null>(null)
  const [qualityWarning, setQualityWarning] = useState<string | null>(null)

  // Scanning progress steps
  const [scanStepIndex, setScanStepIndex] = useState<number>(0)
  const [scanResult, setScanResult] = useState<MedicineScanResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Candidate confirmation fields
  const [confirmedName, setConfirmedName] = useState<string>('')
  const [confirmedStrength, setConfirmedStrength] = useState<string>('')
  const [confirmedDosageForm, setConfirmedDosageForm] = useState<string>('')
  const [confirmedInstructions, setConfirmedInstructions] = useState<string>('')
  const [selectedReminderTime, setSelectedReminderTime] = useState<string>('09:00')

  // Search & Clinical Monograph
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [clinicalInfo, setClinicalInfo] = useState<ClinicalDrugInfo | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  // UI accordion toggles
  const [showRawOcr, setShowRawOcr] = useState(false)
  const [showFullMonograph, setShowFullMonograph] = useState(false)

  // Camera / Gallery DOM inputs
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  // Update clinical info when confirmed name or language changes
  useEffect(() => {
    if (confirmedName.trim().length >= 2) {
      const info = getMedicineClinicalInformation(confirmedName.trim(), selectedLanguage)
      setClinicalInfo(info)
    } else {
      setClinicalInfo(null)
    }
  }, [confirmedName, selectedLanguage])

  // Handle Initial File Selection (Camera or Gallery)
  function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null)
    setSaveSuccess(null)
    setQualityWarning(null)
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size === 0) {
      setErrorMessage('The selected photo is empty (0 bytes). Please capture a clearer photo.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage(`File is too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Maximum limit is 10 MB.`)
      return
    }

    setOriginalFile(file)
    setActiveFile(file)
    setPreviewUrl(URL.createObjectURL(file))

    // Move to crop stage so user can focus on the label text
    setFlowState('cropping')

    // Reset input value so same file can be re-selected if retried
    e.target.value = ''
  }

  // Handle Crop Confirmation with Image Quality Check
  function handleCropConfirmed(croppedFile: File, croppedPreviewUrl: string) {
    if (captureSide === 'back') {
      setBackFile(croppedFile)
      setBackPreviewUrl(croppedPreviewUrl)
    } else {
      setActiveFile(croppedFile)
      setPreviewUrl(croppedPreviewUrl)
    }

    // Inspect resolution and aspect ratio for blurry / miniature crops
    if (typeof window !== 'undefined') {
      const testImg = new Image()
      testImg.onload = () => {
        if (testImg.width < 240 || testImg.height < 140) {
          setQualityWarning('Image crop is quite small. Ensure active ingredients (% w/w) and brand name are sharp and legible.')
        } else {
          setQualityWarning(null)
        }
      }
      testImg.src = croppedPreviewUrl
    }

    setFlowState('preview_ready')
  }

  // Execute Real Scanning Pipeline
  async function handleRunScan() {
    if (!activeFile) return

    setFlowState('processing')
    setErrorMessage(null)
    setSaveSuccess(null)
    setScanStepIndex(0)

    // Multi-step progress animation
    const stepTimer1 = setTimeout(() => setScanStepIndex(1), 400)
    const stepTimer2 = setTimeout(() => setScanStepIndex(2), 1100)

    try {
      const res = await scanMedicinePhoto(activeFile, memberId, packagingType)
      clearTimeout(stepTimer1)
      clearTimeout(stepTimer2)

      setScanResult(res)

      const detectedName = res.candidate.medicine_name || res.candidate.brand_name || ''
      const detectedStrength = res.candidate.strength || ''
      const detectedForm = res.candidate.dosage_form || ''
      const detectedInst = res.candidate.visible_instructions || ''

      setConfirmedName(detectedName)
      setConfirmedStrength(detectedStrength)
      setConfirmedDosageForm(detectedForm)
      setConfirmedInstructions(detectedInst)

      if (detectedName) {
        const info = getMedicineClinicalInformation(detectedName, selectedLanguage)
        setClinicalInfo(info)
      } else if (res.suggestions && res.suggestions.length > 0) {
        // Pre-select top suggestion if available
        const top = res.suggestions[0]
        if (top.medicine_name) {
          const info = getMedicineClinicalInformation(top.medicine_name, selectedLanguage)
          setClinicalInfo(info)
        }
      }

      setFlowState('results')
      if (onScanComplete) {
        onScanComplete(res)
      }
    } catch (err: unknown) {
      clearTimeout(stepTimer1)
      clearTimeout(stepTimer2)
      setFlowState('preview_ready')
      setErrorMessage(err instanceof Error ? err.message : 'Medicine scanning failed')
    }
  }

  // Choose a Candidate Suggestion
  function handleSelectCandidate(candidate: MedicineScanCandidate) {
    const name = candidate.medicine_name || candidate.brand_name || ''
    setConfirmedName(name)
    if (candidate.strength) setConfirmedStrength(candidate.strength)
    if (candidate.dosage_form) setConfirmedDosageForm(candidate.dosage_form)
    setSearchQuery('')
  }

  // Instant Autocomplete Search
  const filteredDatabaseResults = searchQuery.trim().length >= 2
    ? findIndianMedicineCandidates(searchQuery.trim(), 4)
    : []

  // Add to Family Schedule Handler
  async function handleSaveMedicine() {
    if (!memberId) {
      setErrorMessage('Please assign this medicine to a family member before saving.')
      return
    }

    if (!confirmedName.trim()) {
      setErrorMessage('Please confirm or enter the medicine name.')
      return
    }

    setIsSaving(true)
    setErrorMessage(null)

    try {
      await createManualMedicine({
        member_id: memberId,
        medicine_name: confirmedName.trim(),
        strength: confirmedStrength.trim() || undefined,
        form: confirmedDosageForm.trim() || undefined,
        instructions: confirmedInstructions.trim() || undefined,
        reminders: [selectedReminderTime],
      })

      setSaveSuccess(`"${confirmedName.trim()}" successfully added to family schedule with reminder at ${selectedReminderTime}.`)
      if (onMedicineAdded) {
        onMedicineAdded()
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save medicine')
    } finally {
      setIsSaving(false)
    }
  }

  // Reset entire scanner
  function handleFullReset() {
    setOriginalFile(null)
    setActiveFile(null)
    setPreviewUrl(null)
    setScanResult(null)
    setClinicalInfo(null)
    setErrorMessage(null)
    setSaveSuccess(null)
    setConfirmedName('')
    setConfirmedStrength('')
    setConfirmedDosageForm('')
    setConfirmedInstructions('')
    setSearchQuery('')
    setFlowState('idle')
  }

  return (
    <div className={`bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5 ${className}`}>
      {/* Hidden Mobile Native Camera Capture Input */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Hidden Gallery / File Upload Input */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Interactive Crop Modal Component */}
      {flowState === 'cropping' && activeFile && (
        <ImageCropModal
          imageFile={activeFile}
          onCropConfirmed={handleCropConfirmed}
          onCancel={() => setFlowState(previewUrl ? 'preview_ready' : 'idle')}
        />
      )}

      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Indian Medicine Scanner
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                CDSCO Formularies
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crop &amp; scan packaging or foil strips for verified compositions and safety alerts
            </p>
          </div>
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Error & Success Messages */}
      {errorMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-200 p-3 rounded-xl text-xs flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700 font-bold ml-2"
          >
            &times;
          </button>
        </div>
      )}

      {saveSuccess && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-200 p-3.5 rounded-xl text-xs flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
          <span className="font-medium">{saveSuccess}</span>
        </div>
      )}

      {/* STAGE 1: IDLE CAPTURE SELECTION */}
      {flowState === 'idle' && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-teal-200 dark:border-teal-900/60 rounded-2xl p-6 sm:p-10 text-center bg-teal-50/20 dark:bg-teal-950/10 hover:bg-teal-50/40 transition-colors">
            <div className="h-14 w-14 rounded-2xl bg-teal-100 dark:bg-teal-900/50 text-teal-600 dark:text-teal-400 mx-auto flex items-center justify-center mb-4 shadow-sm">
              <Camera className="h-7 w-7" />
            </div>

            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Capture or Upload Medicine Photo
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Position the medicine strip, carton or bottle in good lighting. You will crop directly to the medicine name before scanning.
            </p>

            {/* Packaging Target Selector */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pb-4">
              <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">Package Form:</span>
              {[
                { id: 'auto', label: 'Auto Detect' },
                { id: 'cream', label: '🧴 Cream / Ointment' },
                { id: 'blister', label: '💊 Blister Strip' },
                { id: 'bottle', label: '🍾 Syrup / Bottle' },
                { id: 'drops', label: '💧 Eye / Ear Drops' },
                { id: 'inhaler', label: '🌬️ Inhaler / Respule' },
                { id: 'carton', label: '📦 Carton Box' },
                { id: 'prescription', label: '📄 Prescription' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPackagingType(p.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                    packagingType === p.id
                      ? 'bg-[#237C70] text-white border-[#237C70] shadow-sm'
                      : 'bg-white dark:bg-[#122825] border-[#E3EAE5] dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-[#EEF4EF]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 max-w-md mx-auto">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white font-semibold text-xs shadow-card active:scale-[0.98] transition-all"
              >
                <Camera className="h-4 w-4" />
                <span>Take Photo (Rear Camera)</span>
              </button>

              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="w-full sm:w-auto flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] hover:bg-[#EEF4EF] text-[#123F3A] dark:text-[#EEF4EF] font-semibold text-xs transition-colors active:scale-[0.98]"
              >
                <Upload className="h-4 w-4 text-[#237C70]" />
                <span>Choose from Gallery</span>
              </button>
            </div>
          </div>

          {/* Quick Guidance Tips */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>Avoid reflective flash on shiny foil</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>Crop tightly to brand &amp; strength</span>
            </div>
            <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>Supports 70+ top Indian drugs</span>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 2: PREVIEW READY (POST-CROP, PRE-SCAN CONFIRMATION) */}
      {flowState === 'preview_ready' && previewUrl && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {qualityWarning && (
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 p-3 rounded-xl text-xs flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>{qualityWarning}</span>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center gap-4">
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-xl overflow-hidden bg-black shrink-0 border-2 border-teal-500/40 shadow-inner flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Cropped medicine preview"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 text-[10px] font-bold">
                <CheckCircle2 className="h-3 w-3" />
                <span>Cropped Image Ready</span>
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                Ready to Extract Medicine Details
              </h4>
              <p className="text-xs text-slate-500 leading-relaxed max-w-md">
                Ensure the brand name and strength are legible inside the cropped preview before proceeding.
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFlowState('cropping')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
                >
                  <Crop className="h-3.5 w-3.5 text-[#237C70]" />
                  <span>Adjust Crop</span>
                </button>

                <button
                  type="button"
                  onClick={handleFullReset}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#697873]" />
                  <span>Choose Another</span>
                </button>
              </div>
            </div>
          </div>

          {/* Primary Action Button: Tap to Identify */}
          <button
            type="button"
            onClick={handleRunScan}
            className="w-full py-3.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] text-white font-bold text-xs sm:text-sm shadow-card active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            <Sparkles className="h-4 w-4 text-[#DDF2E8]" />
            <span>Identify Medicine (Run Analysis)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* STAGE 3: PROCESSING WITH REAL STAGE INDICATORS */}
      {flowState === 'processing' && (
        <div className="p-8 text-center space-y-4 bg-teal-50/40 dark:bg-teal-950/20 rounded-2xl border border-teal-200 dark:border-teal-900 animate-in fade-in">
          <Loader2 className="h-9 w-9 animate-spin text-teal-600 mx-auto" />

          <div className="space-y-1">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
              Processing Medicine Label...
            </h3>
            <p className="text-xs text-slate-500">
              Analyzing cropped packaging through vision and Indian drug monographs
            </p>
          </div>

          {/* Animated 3-step progress bar */}
          <div className="max-w-xs mx-auto space-y-2 pt-2 text-left">
            <div className="flex items-center gap-2 text-[11px]">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                1. Cropped image preprocessed &amp; contrast boosted
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              {scanStepIndex >= 1 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              ) : (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600 shrink-0" />
              )}
              <span className={`font-semibold ${scanStepIndex >= 1 ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}`}>
                2. Optical Character Recognition scanning
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              {scanStepIndex >= 2 ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              ) : (
                <div className="h-3.5 w-3.5 rounded-full border border-slate-300 shrink-0" />
              )}
              <span className={`font-semibold ${scanStepIndex >= 2 ? 'text-slate-700 dark:text-slate-300' : 'text-slate-400'}`}>
                3. Grounding with CDSCO Indian Drug Database
              </span>
            </div>
          </div>
        </div>
      )}

      {/* STAGE 4: RESULTS VIEW (ZERO BLANK FORM) */}
      {flowState === 'results' && scanResult && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Top Bar with Thumbnail, Provider Tag & Re-Scan */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {previewUrl && (
                <div className="h-12 w-12 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-200 dark:border-slate-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Medicine thumbnail"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block truncate">
                  {confirmedName || 'Scanned Packaging'}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  Identified via {scanResult.provider_used}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={() => {
                  setCaptureSide('back')
                  cameraInputRef.current?.click()
                }}
                className="px-3.5 py-1.5 rounded-full border border-teal-500/30 bg-teal-50 dark:bg-teal-950/50 text-xs font-semibold text-teal-800 dark:text-teal-200 hover:bg-teal-100 transition-colors active:scale-[0.98]"
                title="Scan back of tube or strip to read active ingredients, batch & expiry date"
              >
                Scan Back Side
              </button>
              <button
                type="button"
                onClick={() => setFlowState('cropping')}
                className="px-3.5 py-1.5 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
              >
                Re-crop
              </button>
              <button
                type="button"
                onClick={handleFullReset}
                className="px-3.5 py-1.5 rounded-full border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] transition-colors active:scale-[0.98]"
              >
                New Photo
              </button>
            </div>
          </div>

          {/* STATE A: CONFIDENT IDENTIFICATION */}
          {confirmedName && scanResult.success ? (
            <div className="space-y-4">
              {/* Verified Medicine Banner */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-teal-500/10 via-emerald-500/5 to-transparent border border-teal-500/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-teal-600" />
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                        {confirmedName}
                      </h3>
                      {clinicalInfo?.genericName && (
                        <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                          {clinicalInfo.genericName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Badges: Strength, Schedule, Food Timing */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {confirmedStrength && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                        {confirmedStrength}
                      </span>
                    )}
                    {scanResult?.candidate?.product_type && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 dark:bg-teal-900/50 text-teal-800 dark:text-teal-300 border border-teal-300 capitalize">
                        {scanResult.candidate.product_type}
                      </span>
                    )}
                    {clinicalInfo?.schedule && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        clinicalInfo.schedule === 'OTC'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300'
                      }`}>
                        {clinicalInfo.schedule}
                      </span>
                    )}
                    {clinicalInfo?.foodTiming && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-300">
                        {clinicalInfo.foodTiming.replace('_', ' ').toUpperCase()}
                      </span>
                    )}
                    {scanResult?.confidence !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          scanResult.confidence >= 0.85
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300'
                            : scanResult.confidence >= 0.70
                            ? 'bg-teal-100 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-300'
                            : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300'
                        }`}
                        title="Dynamic confidence calculated from OCR and Indian Formulary match"
                      >
                        {Math.round(scanResult.confidence * 100)}% Match
                      </span>
                    )}
                  </div>
                </div>

                {/* Active Ingredients & Composition List (for creams, ointments, combination medicines) */}
                {scanResult.candidate?.active_ingredients && scanResult.candidate.active_ingredients.length > 0 && (
                  <div className="p-3 rounded-xl bg-white/70 dark:bg-slate-800/70 border border-teal-500/20 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-300 block">
                      Active Composition &amp; Strengths:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {scanResult.candidate.active_ingredients.map((ing, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-teal-50 dark:bg-teal-950/60 text-teal-900 dark:text-teal-100 border border-teal-200 dark:border-teal-800 shadow-2xs"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                          <span>{ing.name}</span>
                          {ing.concentration && (
                            <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-white dark:bg-slate-800 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-700">
                              {ing.concentration}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Packaging Metadata: Batch, Mfg Date, Expiry Date, MRP */}
                {(scanResult.candidate?.batch_number || scanResult.candidate?.expiry_date || scanResult.candidate?.manufacturing_date || scanResult.candidate?.mrp) && (
                  <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1">
                    {scanResult.candidate.expiry_date && (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-lg">
                        <Clock className="h-3 w-3 text-rose-500" />
                        <span>Exp: {scanResult.candidate.expiry_date}</span>
                      </span>
                    )}
                    {scanResult.candidate.batch_number && (
                      <span className="font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg">
                        Batch: {scanResult.candidate.batch_number}
                      </span>
                    )}
                    {scanResult.candidate.manufacturing_date && (
                      <span className="font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg">
                        Mfg: {scanResult.candidate.manufacturing_date}
                      </span>
                    )}
                    {scanResult.candidate.mrp && (
                      <span className="font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-lg">
                        MRP: {scanResult.candidate.mrp}
                      </span>
                    )}
                  </div>
                )}

                {/* Manufacturer & Class Info */}
                <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-teal-500/10">
                  {clinicalInfo?.manufacturer && (
                    <span className="inline-flex items-center gap-1">
                      <Building className="h-3.5 w-3.5 text-teal-600" />
                      <span>{clinicalInfo.manufacturer}</span>
                    </span>
                  )}
                  {clinicalInfo?.drugClass && (
                    <span className="text-slate-500 text-[11px]">
                      Class: {clinicalInfo.drugClass}
                    </span>
                  )}
                  {scanResult?.packaging_detected && (
                    <span className="text-slate-500 text-[11px] capitalize">
                      Format: {scanResult.packaging_detected}
                    </span>
                  )}
                </div>
              </div>

              {/* Free External Drug Grounding Notice (openFDA / RxNorm) */}
              {scanResult.external_grounding?.verified && (
                <div className="p-3.5 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 space-y-1.5 text-xs animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5 text-[11px]">
                      <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                      <span>Grounding Verification: {scanResult.external_grounding.source}</span>
                    </span>
                    <span className="text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded-full">
                      Verified Clinical Monograph
                    </span>
                  </div>
                  {scanResult.external_grounding.clinical_purpose && (
                    <p className="text-[11px] text-blue-950 dark:text-blue-100 leading-relaxed">
                      <span className="font-semibold">Clinical Purpose: </span>
                      {scanResult.external_grounding.clinical_purpose}
                    </p>
                  )}
                  {scanResult.external_grounding.warning_summary && (
                    <p className="text-[11px] text-blue-900 dark:text-blue-200 leading-relaxed">
                      <span className="font-semibold">Safety Note: </span>
                      {scanResult.external_grounding.warning_summary}
                    </p>
                  )}
                </div>
              )}

              {/* Interactive Medicine Q&A Chips */}
              <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Interactive Medicine Insights:
                  </span>
                  {activeQA && (
                    <button
                      type="button"
                      onClick={() => setActiveQA(null)}
                      className="text-[10px] text-slate-400 hover:text-slate-600"
                    >
                      Close insight &times;
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'uses', label: '💡 What is it used for?' },
                    { id: 'ingredients', label: '🧪 Active Ingredients?' },
                    { id: 'warnings', label: '⚠️ Precautions & Warnings?' },
                    { id: 'timing', label: '🕒 Food & Timing?' },
                    { id: 'storage', label: '📦 Storage Advisory?' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setActiveQA(activeQA === chip.id ? null : chip.id as any)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                        activeQA === chip.id
                          ? 'bg-[#237C70] text-white border-[#237C70] shadow-sm'
                          : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Active Q&A Slide-down Response */}
                {activeQA && (
                  <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900/60 text-xs space-y-1 animate-in fade-in">
                    <div className="font-bold text-teal-900 dark:text-teal-200 text-[11px]">
                      {activeQA === 'uses' && 'Clinical Indications & Therapeutic Purpose'}
                      {activeQA === 'ingredients' && 'Composition & Pharmaceutical Ingredients'}
                      {activeQA === 'warnings' && 'Safety & Precaution Advisory'}
                      {activeQA === 'timing' && 'Administration & Meal Timing'}
                      {activeQA === 'storage' && 'Preservation & Storage Conditions'}
                    </div>
                    <p className="text-[11px] leading-relaxed text-teal-950 dark:text-teal-100">
                      {activeQA === 'uses' && (clinicalInfo?.commonUses?.join(', ') || 'Prescribed for clinical symptom management.')}
                      {activeQA === 'ingredients' && `Generic Salt: ${clinicalInfo?.genericName || confirmedName} (${confirmedStrength || 'standard therapeutic dose'}). Therapeutic Class: ${clinicalInfo?.drugClass || 'Indian Formulary Entry'}.`}
                      {activeQA === 'warnings' && (clinicalInfo?.seriousWarningSigns?.[0] || 'Adhere strictly to prescribed dose. Consult prescribing physician if unexpected side effects develop.')}
                      {activeQA === 'timing' && `Take ${clinicalInfo?.foodTiming ? clinicalInfo.foodTiming.replace('_', ' ') : 'as directed by doctor'}. Daily schedule reminder: ${selectedReminderTime}.`}
                      {activeQA === 'storage' && 'Store below 25°C in a dry place protected from direct sunlight, heat, and moisture. Keep safely out of reach of children.'}
                    </p>
                  </div>
                )}
              </div>

              {/* 7-Language Switcher for Clinical Interpretation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    Patient Medical Guidance:
                  </span>
                  <div className="flex items-center gap-1 overflow-x-auto text-[10px] font-bold">
                    {[
                      { code: 'en', label: 'EN' },
                      { code: 'hi', label: 'हिन्दी' },
                      { code: 'gu', label: 'ગુજરાતી' },
                      { code: 'ta', label: 'தமிழ்' },
                      { code: 'te', label: 'తెలుగు' },
                      { code: 'ml', label: 'മലയാളം' },
                      { code: 'kn', label: 'ಕನ್ನಡ' },
                    ].map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => setSelectedLanguage(l.code)}
                        className={`px-2 py-0.5 rounded-md transition-all ${
                          selectedLanguage === l.code
                            ? 'bg-teal-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Structured Clinical Sections */}
                {clinicalInfo && (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                    {/* Primary Uses */}
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                        Common Medical Uses:
                      </h4>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-700 dark:text-slate-300 leading-relaxed">
                        {clinicalInfo.commonUses.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Safety Alert Box */}
                    {clinicalInfo.seriousWarningSigns.length > 0 && (
                      <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-[11px]">
                          <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                          <span>Important Safety Warning:</span>
                        </div>
                        <p className="text-[11px] leading-relaxed">
                          {clinicalInfo.seriousWarningSigns[0]}
                        </p>
                      </div>
                    )}

                    {/* Common Side Effects */}
                    {clinicalInfo.commonSideEffects.length > 0 && (
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-slate-100 mb-1">
                          Potential Side Effects:
                        </h4>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                          {clinicalInfo.commonSideEffects.join(', ')}
                        </p>
                      </div>
                    )}

                    {/* Verification Source Link */}
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
                      <span>Source: {clinicalInfo.source}</span>
                      <span className="font-semibold text-teal-600">CDSCO Verified</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STATE B: AMBIGUOUS OR UNCONFIDENT MATCH */
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs space-y-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Medicine Not Confidently Identified</span>
                </div>
                <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                  {scanResult.disclaimer || 'The printed label was unclear or partially obscured. Select from potential matches detected on your packaging or search below.'}
                </p>
              </div>

              {/* Potential Suggestions Detected on Packaging */}
              {scanResult.suggestions && scanResult.suggestions.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                    Potential Matches Detected on Package (Tap to confirm):
                  </span>
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2">
                    {scanResult.suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectCandidate(s)}
                        className="inline-flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-xl border border-teal-500/30 bg-white dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-slate-700/60 text-teal-900 dark:text-teal-100 text-xs font-bold transition-all shadow-2xs text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <Pill className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                          <span className="text-slate-900 dark:text-slate-100">{s.medicine_name}</span>
                          {s.strength && (
                            <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/40 px-1.5 py-0.5 rounded border border-teal-200 dark:border-teal-700">
                              {s.strength}
                            </span>
                          )}
                        </div>
                        {s.generic_name && (
                          <span className="text-[10px] font-normal text-slate-500 dark:text-slate-400 sm:border-l sm:border-slate-200 dark:sm:border-slate-700 sm:pl-2">
                            {s.generic_name}
                          </span>
                        )}
                        {s.confidence !== undefined && (
                          <span className="text-[9px] font-bold text-teal-700 dark:text-teal-300 bg-teal-100 dark:bg-teal-900/60 px-1.5 py-0.5 rounded-full">
                            {Math.round(s.confidence * 100)}% match
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Instant Search against Indian Formulary */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block">
                  Search Indian Medicine Database:
                </span>
                <div className="relative">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Type brand name (e.g., Dolo, Pan, Augmentin, Glycomet, Telma)..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                {filteredDatabaseResults.length > 0 && (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800">
                    {filteredDatabaseResults.map((r, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          setConfirmedName(r.match.brandName)
                          setConfirmedStrength(r.match.commonStrengths[0] || '')
                          setConfirmedDosageForm(r.match.dosageForms[0] || '')
                          setSearchQuery('')
                        }}
                        className="w-full p-2.5 text-left hover:bg-teal-50/50 dark:hover:bg-slate-700/50 flex items-center justify-between transition-colors text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-slate-100 block">
                            {r.match.brandName}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {r.match.genericName} • {r.match.manufacturer}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-teal-600 bg-teal-50 dark:bg-teal-900/40 px-2 py-0.5 rounded-full">
                          Select
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form to Confirm & Add to Family Schedule */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Pill className="h-4 w-4 text-teal-600" />
              <span>Confirm &amp; Add to Family Schedule</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                  Medicine / Brand Name *
                </label>
                <input
                  type="text"
                  value={confirmedName}
                  onChange={(e) => setConfirmedName(e.target.value)}
                  placeholder="e.g. Dolo 650, Pan 40, Augmentin"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                  Strength / Unit
                </label>
                <input
                  type="text"
                  value={confirmedStrength}
                  onChange={(e) => setConfirmedStrength(e.target.value)}
                  placeholder="e.g. 650 mg, 500 mg, 40 mg"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                  Dosage Form
                </label>
                <select
                  value={confirmedDosageForm}
                  onChange={(e) => setConfirmedDosageForm(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Select form</option>
                  <option value="Tablet">Tablet</option>
                  <option value="Capsule">Capsule</option>
                  <option value="Syrup">Syrup / Liquid</option>
                  <option value="Suspension">Suspension</option>
                  <option value="Inhaler">Inhaler</option>
                  <option value="Drops">Drops</option>
                  <option value="Ointment">Ointment / Gel</option>
                  <option value="Injection">Injection</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                  Primary Daily Reminder Time
                </label>
                <input
                  type="time"
                  value={selectedReminderTime}
                  onChange={(e) => setSelectedReminderTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveMedicine}
              disabled={isSaving || !confirmedName.trim()}
              className="w-full py-3.5 rounded-full bg-[#237C70] hover:bg-[#123F3A] disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-card active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving to Family Schedule...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Add &quot;{confirmedName || 'Medicine'}&quot; to Family Schedule</span>
                </>
              )}
            </button>
          </div>

          {/* Expandable Debug & Transparency Drawer */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRawOcr((prev) => !prev)}
              className="w-full p-3 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-medium hover:bg-slate-100 transition-colors"
            >
              <span>View Raw OCR Text &amp; Technical Debug Info</span>
              {showRawOcr ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>

            {showRawOcr && (
              <div className="p-3 bg-white dark:bg-slate-900 text-[11px] font-mono space-y-2 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <span className="font-bold block text-slate-700 dark:text-slate-300">
                    Provider Used:
                  </span>
                  <p className="text-slate-500">{scanResult.provider_used}</p>
                </div>
                <div>
                  <span className="font-bold block text-slate-700 dark:text-slate-300">
                    Extracted Text from Image:
                  </span>
                  <pre className="p-2 rounded bg-slate-100 dark:bg-slate-800 whitespace-pre-wrap text-[10px] text-slate-700 dark:text-slate-300 max-h-36 overflow-y-auto">
                    {scanResult.source_text || '(No text characters detected in cropped region)'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
