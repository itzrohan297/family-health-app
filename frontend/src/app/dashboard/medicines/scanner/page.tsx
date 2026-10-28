'use client'

import { useState, useEffect, useRef, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  Camera,
  Upload,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Info,
  ShieldAlert
} from 'lucide-react'
import { fetchFamilyMembers } from '@/lib/services/family-members'
import { FamilyMember } from '@/lib/mock-data'
import { scanMedicinePhoto, createManualMedicine, MedicineScanResponse } from '@/lib/services/medicines'
import { DashboardHeader } from '@/components/DashboardHeader'
import { supabase } from '@/lib/supabase'

function MedicineScannerContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialMemberId = searchParams?.get('memberId') || ''

  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [members, setMembers] = useState<FamilyMember[]>([])
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialMemberId)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)

  const [isScanning, setIsScanning] = useState(false)
  const [scanResult, setScanResult] = useState<MedicineScanResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Edit fields for user review & confirmation
  const [medName, setMedName] = useState('')
  const [strength, setStrength] = useState('')
  const [dosageForm, setDosageForm] = useState('')
  const [manufacturer, setManufacturer] = useState('')
  const [visibleInstructions, setVisibleInstructions] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let isMounted = true
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (isMounted && user) {
        setUserEmail(user.email || null)
      }
    })
    fetchFamilyMembers().then((data) => {
      if (isMounted) {
        setMembers(data)
        if (data.length > 0 && !initialMemberId) {
          setSelectedMemberId(data[0].id)
        }
      }
    }).catch((err) => {
      console.error('Failed to load family members:', err)
    })
    return () => {
      isMounted = false
    }
  }, [initialMemberId])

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
      const res = await scanMedicinePhoto(selectedFile, selectedMemberId || undefined)
      setScanResult(res)

      if (res.candidate) {
        setMedName(res.candidate.medicine_name || res.candidate.brand_name || '')
        setStrength(res.candidate.strength || '')
        setDosageForm(res.candidate.dosage_form || '')
        setManufacturer(res.candidate.manufacturer || '')
        setVisibleInstructions(res.candidate.visible_instructions || '')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to scan medicine photo'
      setErrorMessage(msg)
    } finally {
      setIsScanning(false)
    }
  }

  async function handleConfirmAndSave() {
    if (!selectedMemberId) {
      setErrorMessage('Please select a family member profile')
      return
    }

    if (!medName.trim()) {
      setErrorMessage('Medicine name is required before confirmation')
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await createManualMedicine({
        member_id: selectedMemberId,
        medicine_name: medName.trim(),
        strength: strength.trim() || undefined,
        form: dosageForm.trim() || undefined,
        instructions: visibleInstructions.trim() || undefined,
        reminders: ['08:00', '20:00']
      })

      router.push(`/dashboard/medicines?memberId=${selectedMemberId}&scannedSuccess=true`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create medicine record'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1C1A] flex flex-col text-[#263633] dark:text-[#EEF4EF] font-sans">
      <DashboardHeader userEmail={userEmail} />
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/medicines"
            className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-6 h-6 text-teal-600" />
              Medicine Photo Scanner
            </h1>
            <p className="text-sm text-slate-500">
              Scan a medicine box or bottle label to extract visible details for confirmation
            </p>
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-amber-900 text-sm">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold block mb-0.5">Medical Safety Guarantee</span>
          This tool extracts visibly printed text from your medicine label for your review. It does NOT prescribe medication or replace medical advice. Always confirm details before taking any medicine.
        </div>
      </div>

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-xs text-red-600 font-medium hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-2">
        <label className="block text-sm font-medium text-slate-700">
          Target Family Member
        </label>
        <select
          value={selectedMemberId}
          onChange={(e) => setSelectedMemberId(e.target.value)}
          className="w-full sm:w-72 px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          {members.length === 0 ? (
            <option value="">No profiles found</option>
          ) : (
            members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.relationship})
              </option>
            ))
          )}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
        {!imagePreviewUrl ? (
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center space-y-4 hover:border-teal-500 transition-colors bg-slate-50/50">
            <div className="w-14 h-14 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mx-auto">
              <Camera className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Take or Upload Medicine Photo
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Ensure medicine name and strength are clearly visible under good lighting (JPG, JPEG, PNG, max 10MB)
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelect}
                className="hidden"
                id="camera-input"
              />
              <label
                htmlFor="camera-input"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm rounded-lg shadow-sm transition-colors"
              >
                <Camera className="w-4 h-4" />
                Use Device Camera
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png"
                onChange={handleFileSelect}
                className="hidden"
                id="file-input"
              />
              <label
                htmlFor="file-input"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-lg shadow-sm transition-colors"
              >
                <Upload className="w-4 h-4 text-slate-500" />
                Upload Photo File
              </label>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative rounded-xl overflow-hidden bg-slate-900 max-h-80 flex items-center justify-center border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imagePreviewUrl}
                alt="Medicine Preview"
                className="max-h-80 w-auto object-contain"
              />
              <button
                onClick={handleRetake}
                className="absolute top-3 right-3 bg-black/70 hover:bg-black text-white px-3 py-1.5 rounded-lg text-xs font-medium backdrop-blur-sm flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Retake Photo
              </button>
            </div>

            {!scanResult && (
              <button
                onClick={handleRunScan}
                disabled={isScanning}
                className="w-full py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-medium text-base rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    Analyzing Medicine Photo...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Scan & Extract Visible Information
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {scanResult && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">Candidate Medicine Details</h2>
            </div>
            <span className="text-xs px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-medium">
              Provider: {scanResult.provider_used}
            </span>
          </div>

          {scanResult.uncertain_fields && scanResult.uncertain_fields.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900 flex items-center gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Uncertain Fields:</strong> {scanResult.uncertain_fields.join(', ')}. Please verify these fields below before saving.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Medicine Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="e.g. Amoxicillin"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Strength / Concentration
              </label>
              <input
                type="text"
                value={strength}
                onChange={(e) => setStrength(e.target.value)}
                placeholder="e.g. 500 mg"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Dosage Form
              </label>
              <input
                type="text"
                value={dosageForm}
                onChange={(e) => setDosageForm(e.target.value)}
                placeholder="e.g. Tablet, Capsule, Syrup"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Manufacturer / Brand
              </label>
              <input
                type="text"
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                placeholder="e.g. Pfizer, Sun Pharma"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Visible Printed Instructions
              </label>
              <input
                type="text"
                value={visibleInstructions}
                onChange={(e) => setVisibleInstructions(e.target.value)}
                placeholder="e.g. Store in a cool place, take after meals"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              onClick={handleRetake}
              className="px-4 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors"
            >
              Cancel / Retake
            </button>
            <button
              onClick={handleConfirmAndSave}
              disabled={isSubmitting || !medName.trim()}
              className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg shadow-sm flex items-center gap-2 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Saving Medicine...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm & Configure Reminder Schedule
                </>
              )}
            </button>
          </div>
        </div>
      )}
      </main>
    </div>
  )
}

export default function MedicineScannerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">Loading medicine scanner...</div>}>
      <MedicineScannerContent />
    </Suspense>
  )
}
