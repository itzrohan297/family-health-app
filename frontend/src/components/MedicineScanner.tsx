'use client'

import React, { useState, useRef } from 'react'
import {
  Camera,
  Upload,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ShieldAlert,
  Loader2,
  X,
} from 'lucide-react'
import { scanMedicinePhoto, MedicineScanResponse } from '@/lib/services/medicines'

export interface MedicineScannerProps {
  memberId?: string
  onScanComplete?: (result: MedicineScanResponse) => void
  onCancel?: () => void
  className?: string
}

export function MedicineScanner({
  memberId,
  onScanComplete,
  onCancel,
  className = '',
}: MedicineScannerProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<MedicineScanResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    setErrorMessage(null)
    setScanResult(null)

    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      if (file.size > 10 * 1024 * 1024) {
        setErrorMessage('File size exceeds maximum limit of 10MB')
        return
      }
      setSelectedFile(file)
      setImagePreviewUrl(URL.createObjectURL(file))
    }
  }

  function handleRetake() {
    setSelectedFile(null)
    setImagePreviewUrl(null)
    setScanResult(null)
    setErrorMessage(null)
    if (cameraInputRef.current) cameraInputRef.current.value = ''
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleRunScan() {
    if (!selectedFile) {
      setErrorMessage('Please select or capture a medicine photo first')
      return
    }

    setIsScanning(true)
    setErrorMessage(null)

    try {
      const res = await scanMedicinePhoto(selectedFile, memberId)
      setScanResult(res)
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

  return (
    <div className={`bg-white dark:bg-[#122825] border border-[#E3EAE5] dark:border-white/10 rounded-2xl p-5 shadow-sm space-y-4 ${className}`}>
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Camera className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              Medicine Label Scanner
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300">
                OCR &amp; Vision
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Capture or upload packaging to extract printed medicine details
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
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Safety Notice */}
      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
        <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <p>
          <strong>Safety Notice:</strong> Text is extracted directly from the visible label. Always inspect and confirm the name, strength, and dosage before logging.
        </p>
      </div>

      {/* Error Message */}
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

      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileSelect}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileSelect}
      />

      {/* Upload & Preview State */}
      {!imagePreviewUrl ? (
        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-6 text-center space-y-4">
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 text-white font-medium text-xs hover:bg-teal-700 transition-colors shadow-sm"
            >
              <Camera className="h-4 w-4" />
              Use Camera
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Upload className="h-4 w-4" />
              Upload Image
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            JPG, PNG, or WebP up to 10MB. Ensure medicine name and strength are clearly visible.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 flex items-center justify-center max-h-60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagePreviewUrl}
              alt="Medicine preview"
              className="max-h-60 w-auto object-contain"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRetake}
              disabled={isScanning}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Retake / Choose Another
            </button>

            <button
              type="button"
              onClick={handleRunScan}
              disabled={isScanning}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 text-white font-medium text-xs hover:bg-teal-700 disabled:opacity-50 transition-colors shadow-sm"
            >
              {isScanning ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing Label...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-teal-200" />
                  Extract Details
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Scan Results Display */}
      {scanResult && (
        <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Extracted Information
            </span>
            <span className="text-[10px] text-slate-500">
              Provider: {scanResult.provider_used}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-slate-700 dark:text-slate-300">
            <div>
              <span className="text-[10px] text-slate-400 block">Medicine Name</span>
              <span className="font-semibold">{scanResult.candidate.medicine_name || 'Not detected'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Strength</span>
              <span>{scanResult.candidate.strength || 'Not detected'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Dosage Form</span>
              <span>{scanResult.candidate.dosage_form || 'Not detected'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Active Ingredient</span>
              <span>{scanResult.candidate.generic_name || 'Not detected'}</span>
            </div>
          </div>

          {scanResult.disclaimer && (
            <p className="text-[10px] text-slate-400 italic pt-1 border-t border-slate-200 dark:border-slate-800">
              {scanResult.disclaimer}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
