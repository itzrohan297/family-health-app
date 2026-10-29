'use client'

import React, { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  X,
  Pill,
  Info,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Plus,
} from 'lucide-react'
import { scanMedicinePhoto, createManualMedicine, MedicineScanResponse } from '@/lib/services/medicines'
import { UnifiedMediaCapture } from './UnifiedMediaCapture'
import {
  getMedicineClinicalInformation,
  ClinicalDrugInfo,
  CLINICAL_SAFETY_TEXTS,
} from '@/lib/services/medicine-knowledge'
import { useTranslation } from '@/lib/i18n'

export interface MedicineScannerProps {
  memberId?: string
  onScanComplete?: (result: MedicineScanResponse) => void
  onMedicineAdded?: () => void
  onCancel?: () => void
  className?: string
}

export function MedicineScanner({
  memberId,
  onScanComplete,
  onMedicineAdded,
  onCancel,
  className = '',
}: MedicineScannerProps) {
  const { language } = useTranslation()
  const safetyTexts = CLINICAL_SAFETY_TEXTS[language] || CLINICAL_SAFETY_TEXTS.en

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<MedicineScanResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showCaptureModal, setShowCaptureModal] = useState<boolean>(false)

  // Editable candidate fields for user verification
  const [editedName, setEditedName] = useState('')
  const [editedStrength, setEditedStrength] = useState('')
  const [editedDosageForm, setEditedDosageForm] = useState('')
  const [editedInstructions, setEditedInstructions] = useState('')
  const [showRawText, setShowRawText] = useState(false)

  // Clinical information state
  const [clinicalInfo, setClinicalInfo] = useState<ClinicalDrugInfo | null>(null)
  const [isSavingMedicine, setIsSavingMedicine] = useState(false)
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null)

  function handleMediaCaptured(file: File, previewUrl: string) {
    setSelectedFile(file)
    setImagePreviewUrl(previewUrl)
    setShowCaptureModal(false)
    setErrorMessage(null)
    setScanResult(null)
    setClinicalInfo(null)
    setSaveSuccessMessage(null)

    // Trigger auto-scan
    runScan(file)
  }

  async function runScan(file: File) {
    setIsScanning(true)
    setErrorMessage(null)

    try {
      const res = await scanMedicinePhoto(file, memberId)
      setScanResult(res)

      const name = res.candidate.medicine_name || res.candidate.brand_name || ''
      const str = res.candidate.strength || ''
      const form = res.candidate.dosage_form || ''
      const inst = res.candidate.visible_instructions || ''

      setEditedName(name)
      setEditedStrength(str)
      setEditedDosageForm(form)
      setEditedInstructions(inst)

      if (name) {
        const info = getMedicineClinicalInformation(name, language)
        setClinicalInfo(info)
      }

      if (onScanComplete) {
        onScanComplete(res)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to scan medicine label'
      setErrorMessage(msg)
    } finally {
      setIsScanning(false)
    }
  }

  function handleNameChange(name: string) {
    setEditedName(name)
    if (name.trim().length >= 3) {
      const info = getMedicineClinicalInformation(name.trim(), language)
      setClinicalInfo(info)
    }
  }

  async function handleSaveToSchedule() {
    if (!memberId) {
      setErrorMessage('Please select a family member before adding this medicine to the schedule.')
      return
    }

    if (!editedName.trim()) {
      setErrorMessage('Please confirm or enter the medicine name.')
      return
    }

    setIsSavingMedicine(true)
    setErrorMessage(null)
    setSaveSuccessMessage(null)

    try {
      await createManualMedicine({
        member_id: memberId,
        medicine_name: editedName.trim(),
        strength: editedStrength.trim() || undefined,
        form: editedDosageForm.trim() || undefined,
        instructions: editedInstructions.trim() || undefined,
        reminders: ['09:00'],
      })

      setSaveSuccessMessage(`"${editedName.trim()}" successfully added to family medicine schedule.`)
      if (onMedicineAdded) {
        onMedicineAdded()
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save medicine'
      setErrorMessage(msg)
    } finally {
      setIsSavingMedicine(false)
    }
  }

  function handleReset() {
    setSelectedFile(null)
    setImagePreviewUrl(null)
    setScanResult(null)
    setClinicalInfo(null)
    setErrorMessage(null)
    setSaveSuccessMessage(null)
    setEditedName('')
    setEditedStrength('')
    setEditedDosageForm('')
  }

  return (
    <div className={`bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-5 ${className}`}>
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Pill className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              Medicine Label &amp; Strip Scanner
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                Hybrid OCR &amp; Vision
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Scan packaging or strips to extract verified active ingredients and clinical safety warnings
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

      {/* Clinical Safety Banner */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">{safetyTexts.disclaimerTitle}</p>
          <p className="leading-relaxed text-[11px] text-amber-800 dark:text-amber-300">
            {safetyTexts.disclaimerBody}
          </p>
        </div>
      </div>

      {/* Error / Success Messages */}
      {errorMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-rose-800 dark:text-rose-200 p-3 rounded-xl text-xs flex items-center justify-between">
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

      {saveSuccessMessage && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-200 p-3 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {/* Main View: Ingestion trigger or Results */}
      {!selectedFile || showCaptureModal ? (
        <UnifiedMediaCapture
          mode="medicine"
          title="Capture Medicine Box or Strip"
          description="Position the medicine packaging or foil strip in good lighting"
          onCapture={handleMediaCaptured}
          onCancel={selectedFile ? () => setShowCaptureModal(false) : onCancel}
        />
      ) : (
        <div className="space-y-5">
          {/* Top Bar with Preview Thumbnail and Retake Button */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {imagePreviewUrl && (
                <div className="h-12 w-12 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-200 dark:border-slate-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imagePreviewUrl}
                    alt="Medicine thumbnail"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 block truncate">
                  {selectedFile.name}
                </span>
                <span className="text-[10px] text-slate-500">
                  {(selectedFile.size / 1024).toFixed(0)} KB • Scanned via {scanResult?.provider_used || 'OCR Engine'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowCaptureModal(true)}
              className="w-full sm:w-auto px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 transition-colors"
            >
              Scan Another Photo
            </button>
          </div>

          {/* Loading State */}
          {isScanning && (
            <div className="p-8 text-center space-y-3 bg-teal-50/50 dark:bg-teal-950/20 rounded-2xl border border-teal-200 dark:border-teal-900">
              <Loader2 className="h-8 w-8 animate-spin text-teal-600 mx-auto" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Running Optical Character Recognition &amp; Vision Analysis...
              </p>
              <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                Extracting medicine name, active ingredients, batch details, and pharmacological safety data
              </p>
            </div>
          )}

          {/* Extracted Form for User Review & Confirmation */}
          {scanResult && !isScanning && (
            <div className="space-y-4">
              {!scanResult.success || !scanResult.candidate.medicine_name ? (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs space-y-2">
                  <div className="flex items-center gap-2 font-bold">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Medicine Not Confidently Identified</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                    {scanResult.disclaimer || 'The label could not be recognized with certainty. Please type the medicine name below or capture a clearer photo.'}
                  </p>
                </div>
              ) : null}

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    {scanResult.success && scanResult.candidate.medicine_name ? (
                      <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    ) : (
                      <Pill className="h-4 w-4 text-slate-500" />
                    )}
                    {scanResult.success && scanResult.candidate.medicine_name
                      ? 'Detected Medicine Details (Please Verify)'
                      : 'Enter Medicine Details'}
                  </span>

                  {/* Confidence Badge */}
                  {scanResult.candidate.confidence !== undefined && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        scanResult.candidate.confidence >= 0.7
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300'
                          : scanResult.candidate.confidence >= 0.4
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300'
                          : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border-rose-300'
                      }`}
                    >
                      {(scanResult.candidate.confidence * 100).toFixed(0)}% OCR Confidence
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                      Medicine / Brand Name *
                    </label>
                    <input
                      type="text"
                      value={editedName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="e.g. Paracetamol, Dolo, Metformin"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                      Strength / Potency
                    </label>
                    <input
                      type="text"
                      value={editedStrength}
                      onChange={(e) => setEditedStrength(e.target.value)}
                      placeholder="e.g. 500 mg, 650 mg, 20 mg"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                      Dosage Form
                    </label>
                    <input
                      type="text"
                      value={editedDosageForm}
                      onChange={(e) => setEditedDosageForm(e.target.value)}
                      placeholder="e.g. Tablet, Capsule, Syrup"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 block">
                      Instructions / Notes
                    </label>
                    <input
                      type="text"
                      value={editedInstructions}
                      onChange={(e) => setEditedInstructions(e.target.value)}
                      placeholder="e.g. 1 tablet after meals as advised"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {/* Raw OCR Text Dropdown */}
                {scanResult.source_text && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowRawText(!showRawText)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-teal-600 flex items-center gap-1"
                    >
                      {showRawText ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      <span>{showRawText ? 'Hide Raw OCR Text' : 'View Raw Extracted Text'}</span>
                    </button>
                    {showRawText && (
                      <pre className="mt-2 p-2.5 bg-slate-100 dark:bg-slate-950 rounded-lg text-[10px] text-slate-600 dark:text-slate-400 font-mono overflow-x-auto whitespace-pre-wrap max-h-36">
                        {scanResult.source_text}
                      </pre>
                    )}
                  </div>
                )}
              </div>

              {/* Comprehensive Clinical Drug Information */}
              {clinicalInfo && (
                <div className="border border-teal-200 dark:border-teal-900/60 rounded-2xl bg-teal-50/30 dark:bg-teal-950/10 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-teal-100 dark:border-teal-900/40 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-teal-950 dark:text-teal-100">
                          {clinicalInfo.medicineName}
                        </h4>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            clinicalInfo.verifiedSource
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300'
                          }`}
                        >
                          {clinicalInfo.verifiedSource ? safetyTexts.verifiedBadge : safetyTexts.unverifiedBadge}
                        </span>
                      </div>
                      <p className="text-xs text-teal-800 dark:text-teal-300 mt-0.5">
                        Active Ingredient: <strong>{clinicalInfo.genericName}</strong> ({clinicalInfo.drugClass})
                      </p>
                    </div>

                    <span className="text-[10px] text-slate-400">
                      Source: {clinicalInfo.source}
                    </span>
                  </div>

                  {/* Common Uses */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                      <Info className="h-3.5 w-3.5 text-teal-600" />
                      What is it commonly prescribed for?
                    </span>
                    <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1 pl-1">
                      {clinicalInfo.commonUses.map((use, i) => (
                        <li key={i}>{use}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Side Effects & Red Flags */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                      <span className="font-bold text-slate-800 dark:text-slate-200 block">
                        Common Expected Side Effects:
                      </span>
                      <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 space-y-1 text-[11px]">
                        {clinicalInfo.commonSideEffects.map((se, i) => (
                          <li key={i}>{se}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900 space-y-1.5">
                      <span className="font-bold text-rose-800 dark:text-rose-300 block flex items-center gap-1">
                        <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                        Serious Warning Signs (Seek Help):
                      </span>
                      <ul className="list-disc list-inside text-rose-700 dark:text-rose-300 space-y-1 text-[11px]">
                        {clinicalInfo.seriousWarningSigns.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Questions to Ask Doctor & Precautions */}
                  <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      Key Precautions &amp; Questions for Your Pharmacist / Doctor:
                    </span>
                    <ul className="list-disc list-inside text-slate-600 dark:text-slate-400 space-y-1 text-[11px]">
                      {clinicalInfo.questionsForDoctor.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Storage */}
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span><strong>Storage:</strong> {clinicalInfo.storageInstructions}</span>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 transition-colors"
                >
                  Discard &amp; Scan Another
                </button>

                {memberId && (
                  <button
                    type="button"
                    onClick={handleSaveToSchedule}
                    disabled={isSavingMedicine || !editedName.trim()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all"
                  >
                    {isSavingMedicine ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving to Schedule...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        <span>Add to Family Medicine Schedule</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
