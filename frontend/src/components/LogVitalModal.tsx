'use client'

import React, { useState } from 'react'
import {
  Activity,
  X,
  CheckCircle2,
  AlertCircle,
  HeartPulse,
  Scale,
  Thermometer,
  Droplet,
  Loader2,
  Camera,
  Info,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { recordHealthMetric } from '@/lib/services/metrics'
import { UnifiedMediaCapture } from './UnifiedMediaCapture'
import { runClientSideMedicineOCR } from '@/lib/services/medicine-knowledge'

interface LogVitalModalProps {
  isOpen: boolean
  onClose: () => void
  members: FamilyMember[]
  defaultMemberId?: string
  onVitalLogged?: () => void
}

const COMMON_VITALS = [
  { name: 'Blood Pressure', unit: 'mmHg', placeholder: '120/80', icon: HeartPulse, type: 'bp' },
  { name: 'Blood Sugar / Glucose', unit: 'mg/dL', placeholder: '95', icon: Droplet, type: 'glucose' },
  { name: 'Heart Rate', unit: 'bpm', placeholder: '72', icon: Activity, type: 'generic' },
  { name: 'Body Weight', unit: 'kg', placeholder: '68.5', icon: Scale, type: 'generic' },
  { name: 'Oxygen Saturation (SpO2)', unit: '%', placeholder: '98', icon: Activity, type: 'generic' },
  { name: 'Body Temperature', unit: '°F', placeholder: '98.6', icon: Thermometer, type: 'generic' },
]

export function LogVitalModal({
  isOpen,
  onClose,
  members,
  defaultMemberId,
  onVitalLogged,
}: LogVitalModalProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    defaultMemberId || members[0]?.id || ''
  )
  const [selectedVitalIndex, setSelectedVitalIndex] = useState<number>(0)
  const [entryMode, setEntryMode] = useState<'manual' | 'camera'>('manual')

  // Generic value
  const [value, setValue] = useState('')
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])

  // Specialized BP inputs
  const [systolic, setSystolic] = useState('')
  const [diastolic, setDiastolic] = useState('')
  const [pulse, setPulse] = useState('')
  const [posture, setPosture] = useState<'Sitting' | 'Standing' | 'Lying down'>('Sitting')

  // Specialized Glucose inputs
  const [glucoseContext, setGlucoseContext] = useState<'Fasting' | 'Before Meal' | 'Post-Meal (2hr)' | 'Bedtime' | 'Random'>('Fasting')

  // Custom vital fields
  const [customMetricName, setCustomMetricName] = useState('')
  const [customUnit, setCustomUnit] = useState('')

  // State & Status
  const [isOcrProcessing, setIsOcrProcessing] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [ocrSuccessNotice, setOcrSuccessNotice] = useState<string | null>(null)

  if (!isOpen) return null

  const isCustom = selectedVitalIndex === COMMON_VITALS.length
  const currentVital = !isCustom ? COMMON_VITALS[selectedVitalIndex] : null

  // Compute final metric name and unit
  let metricName = isCustom ? customMetricName : currentVital?.name || ''
  const metricUnit = isCustom ? customUnit : currentVital?.unit || ''

  if (currentVital?.type === 'glucose') {
    metricName = `Blood Glucose (${glucoseContext})`
  }

  // Handle OCR from photo capture of BP Monitor or Glucometer LCD
  async function handleLcdCapture(file: File) {
    setIsOcrProcessing(true)
    setErrorMessage(null)
    setOcrSuccessNotice(null)

    try {
      const ocrResult = await runClientSideMedicineOCR(file)
      const text = ocrResult.source_text || ''

      if (currentVital?.type === 'bp') {
        // Look for BP format: e.g. 120/80 or 128 82
        const bpMatch = text.match(/(\d{2,3})\s*(?:[\/\-\s])\s*(\d{2,3})/)
        const pulseMatch = text.match(/(?:pulse|pr|bpm|hr)\s*[:.]?\s*(\d{2,3})/i)

        if (bpMatch) {
          const sys = bpMatch[1]
          const dia = bpMatch[2]
          setSystolic(sys)
          setDiastolic(dia)
          setValue(`${sys}/${dia}`)
          if (pulseMatch) {
            setPulse(pulseMatch[1])
          }
          setOcrSuccessNotice(`Detected BP: ${sys}/${dia} mmHg ${pulseMatch ? `• Pulse: ${pulseMatch[1]} bpm` : ''}. Please confirm below.`)
          setEntryMode('manual')
        } else {
          setErrorMessage('Could not clearly isolate BP numbers from monitor display. Please enter values manually.')
          setEntryMode('manual')
        }
      } else if (currentVital?.type === 'glucose') {
        // Look for 2 or 3 digit glucose number (e.g. 95, 118, 142)
        const glucMatch = text.match(/\b([4-9]\d|[1-4]\d{2})\b/)
        if (glucMatch) {
          setValue(glucMatch[1])
          setOcrSuccessNotice(`Detected Glucose: ${glucMatch[1]} mg/dL. Please confirm context and reading below.`)
          setEntryMode('manual')
        } else {
          setErrorMessage('Could not isolate glucose digits from meter display. Please enter value manually.')
          setEntryMode('manual')
        }
      } else {
        // Generic number extraction
        const numMatch = text.match(/(\d+(?:\.\d+)?)/)
        if (numMatch) {
          setValue(numMatch[1])
          setOcrSuccessNotice(`Detected value: ${numMatch[1]}. Please verify below.`)
          setEntryMode('manual')
        } else {
          setErrorMessage('Could not automatically parse display digits. Please enter value manually.')
          setEntryMode('manual')
        }
      }
    } catch (err: unknown) {
      console.warn('OCR error on LCD capture:', err)
      setErrorMessage('Automatic display extraction failed. Please enter the value manually.')
      setEntryMode('manual')
    } finally {
      setIsOcrProcessing(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!selectedMemberId) {
      setErrorMessage('Please select a family member.')
      return
    }

    if (!metricName.trim()) {
      setErrorMessage('Please specify the vital/metric name.')
      return
    }

    // Determine final submission value & unit
    let finalValue = value.trim()
    let finalUnit = metricUnit.trim()
    if (currentVital?.type === 'bp') {
      if (!systolic || !diastolic) {
        setErrorMessage('Please enter both Systolic and Diastolic numbers (e.g. 120 and 80).')
        return
      }
      const sysNum = parseFloat(systolic)
      const diaNum = parseFloat(diastolic)
      if (isNaN(sysNum) || isNaN(diaNum) || sysNum < 40 || sysNum > 300 || diaNum < 30 || diaNum > 200) {
        setErrorMessage('Please enter plausible blood pressure values (Systolic: 40–300, Diastolic: 30–200 mmHg).')
        return
      }
      if (sysNum <= diaNum) {
        setErrorMessage('Systolic pressure must be greater than Diastolic pressure.')
        return
      }

      finalValue = `${Math.round(sysNum)}/${Math.round(diaNum)}`
      if (pulse.trim()) {
        const pulseNum = parseFloat(pulse)
        if (isNaN(pulseNum) || pulseNum < 30 || pulseNum > 250) {
          setErrorMessage('Please enter a plausible pulse rate (30–250 bpm).')
          return
        }
        finalUnit = `mmHg (Pulse: ${Math.round(pulseNum)} bpm, ${posture})`
      } else {
        finalUnit = `mmHg (${posture})`
      }
    } else if (currentVital?.type === 'glucose') {
      const glucNum = parseFloat(finalValue)
      if (isNaN(glucNum) || glucNum < 20 || glucNum > 1000) {
        setErrorMessage('Please enter a plausible blood glucose value (20–1000 mg/dL).')
        return
      }
    }

    if (!finalValue) {
      setErrorMessage('Please enter the measurement value.')
      return
    }

    setIsSubmitting(true)
    try {
      await recordHealthMetric({
        memberId: selectedMemberId,
        metricName: metricName.trim(),
        metricValue: finalValue,
        metricUnit: finalUnit,
        testDate,
      })

      setSuccessMessage('Vital measurement recorded successfully in family vault.')
      setValue('')
      setSystolic('')
      setDiastolic('')
      setPulse('')

      if (onVitalLogged) {
        onVitalLogged()
      }
      setTimeout(() => {
        onClose()
        setSuccessMessage(null)
      }, 1000)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to record vital'
      setErrorMessage(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto font-sans">
      <div className="w-full max-w-xl rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] shadow-card-elevated overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
        {/* Header */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                Log Health Metric &amp; Vitals
              </h2>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                Record clinical readings manually or extract directly from device displays
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[#697873] hover:text-[#123F3A] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] transition-colors active:scale-[0.98]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {/* Status Messages */}
          {errorMessage && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {ocrSuccessNotice && (
            <div className="p-3 text-xs bg-teal-50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-900/40 text-teal-800 dark:text-teal-300 rounded-xl flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
              <span>{ocrSuccessNotice}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Mode Switcher: Manual vs Camera */}
          <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-2xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setEntryMode('manual')}
              className={`py-2 px-3 rounded-xl transition-all ${
                entryMode === 'manual'
                  ? 'bg-white dark:bg-[#122825] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Manual Entry
            </button>
            <button
              type="button"
              onClick={() => setEntryMode('camera')}
              className={`py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all ${
                entryMode === 'camera'
                  ? 'bg-white dark:bg-[#122825] text-teal-700 dark:text-teal-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Scan Device Display (OCR)</span>
            </button>
          </div>

          {/* CAMERA / OCR CAPTURE MODE */}
          {entryMode === 'camera' ? (
            <div className="space-y-4">
              {isOcrProcessing ? (
                <div className="p-8 text-center space-y-3 bg-teal-50/50 dark:bg-teal-950/20 rounded-2xl border border-teal-200 dark:border-teal-900">
                  <Loader2 className="h-8 w-8 animate-spin text-teal-600 mx-auto" />
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Extracting Numbers from Monitor Screen...
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Using in-browser OCR to detect systolic, diastolic, or blood glucose digits
                  </p>
                </div>
              ) : (
                <UnifiedMediaCapture
                  mode={currentVital?.type === 'bp' ? 'bp_meter' : currentVital?.type === 'glucose' ? 'glucometer' : 'general'}
                  title={`Capture ${currentVital?.name || 'Monitor'} Screen`}
                  description="Position the digital numbers in sharp focus with no flash glare"
                  onCapture={handleLcdCapture}
                  onCancel={() => setEntryMode('manual')}
                />
              )}
            </div>
          ) : (
            /* MANUAL FORM ENTRY */
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Family Member Select */}
              <div>
                <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                  Family Member *
                </label>
                <select
                  value={selectedMemberId}
                  onChange={(e) => setSelectedMemberId(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.relationship || 'Self'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Vital Type Selector */}
              <div>
                <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                  Measurement Type
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {COMMON_VITALS.map((vital, idx) => {
                    const Icon = vital.icon
                    const isSelected = selectedVitalIndex === idx
                    return (
                      <button
                        key={vital.name}
                        type="button"
                        onClick={() => {
                          setSelectedVitalIndex(idx)
                          setValue('')
                        }}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-[#237C70] bg-[#DDF2E8]/40 dark:bg-[#193833]/40 text-[#123F3A] dark:text-[#DDF2E8] font-bold'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-[#237C70]' : 'text-slate-400'}`} />
                        <span className="text-[11px] truncate">{vital.name}</span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVitalIndex(COMMON_VITALS.length)
                      setValue('')
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                      isCustom
                        ? 'border-[#237C70] bg-[#DDF2E8]/40 dark:bg-[#193833]/40 text-[#123F3A] dark:text-[#DDF2E8] font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Activity className={`w-4 h-4 shrink-0 ${isCustom ? 'text-[#237C70]' : 'text-slate-400'}`} />
                    <span className="text-[11px]">Custom Vital</span>
                  </button>
                </div>
              </div>

              {/* SPECIALIZED INPUT: Blood Pressure */}
              {currentVital?.type === 'bp' && (
                <div className="p-4 bg-teal-50/40 dark:bg-teal-950/20 rounded-2xl border border-teal-100 dark:border-teal-900/40 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Systolic (Top Number) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="e.g. 120"
                          value={systolic}
                          onChange={(e) => setSystolic(e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="absolute right-3 top-2 text-[10px] text-slate-400">mmHg</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Diastolic (Bottom Number) *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="e.g. 80"
                          value={diastolic}
                          onChange={(e) => setDiastolic(e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="absolute right-3 top-2 text-[10px] text-slate-400">mmHg</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Pulse Rate (Optional)
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          placeholder="e.g. 72"
                          value={pulse}
                          onChange={(e) => setPulse(e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="absolute right-3 top-2 text-[10px] text-slate-400">bpm</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Measurement Position
                      </label>
                      <select
                        value={posture}
                        onChange={(e) => setPosture(e.target.value as 'Sitting' | 'Standing' | 'Lying down')}
                        className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="Sitting">Sitting</option>
                        <option value="Standing">Standing</option>
                        <option value="Lying down">Lying down</option>
                      </select>
                    </div>
                  </div>

                  {/* AHA Blood Pressure Guidelines Reference */}
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 space-y-1">
                    <p className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Info className="h-3 w-3 text-teal-600" />
                      American Heart Association Reference:
                    </p>
                    <p>• Normal: &lt;120 and &lt;80 mmHg</p>
                    <p>• Elevated: 120–129 and &lt;80 mmHg</p>
                    <p>• Hypertension Stage 1: 130–139 or 80–89 mmHg</p>
                  </div>
                </div>
              )}

              {/* SPECIALIZED INPUT: Blood Glucose */}
              {currentVital?.type === 'glucose' && (
                <div className="p-4 bg-teal-50/40 dark:bg-teal-950/20 rounded-2xl border border-teal-100 dark:border-teal-900/40 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Glucose Reading *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.1"
                          placeholder="e.g. 95"
                          value={value}
                          onChange={(e) => setValue(e.target.value)}
                          className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="absolute right-3 top-2 text-[10px] text-slate-400">mg/dL</span>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Measurement Context *
                      </label>
                      <select
                        value={glucoseContext}
                        onChange={(e) => setGlucoseContext(e.target.value as 'Fasting' | 'Before Meal' | 'Post-Meal (2hr)' | 'Bedtime' | 'Random')}
                        className="w-full text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        <option value="Fasting">Fasting (Morning Before Food)</option>
                        <option value="Before Meal">Before Meal (Pre-prandial)</option>
                        <option value="Post-Meal (2hr)">Post-Meal (2 Hours After Food)</option>
                        <option value="Bedtime">Bedtime</option>
                        <option value="Random">Random / Ad-hoc</option>
                      </select>
                    </div>
                  </div>

                  {/* ADA Glucose Guidelines Reference */}
                  <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 space-y-1">
                    <p className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <Info className="h-3 w-3 text-teal-600" />
                      American Diabetes Association (ADA) Reference:
                    </p>
                    <p>• Fasting Target: 70–99 mg/dL (Normal) | 100–125 mg/dL (Pre-diabetes)</p>
                    <p>• 2hr Post-Meal Target: &lt;140 mg/dL (Normal) | 140–199 mg/dL (Pre-diabetes)</p>
                  </div>
                </div>
              )}

              {/* GENERIC / CUSTOM VITAL VALUE INPUT */}
              {currentVital?.type === 'generic' && (
                <div>
                  <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                    {currentVital.name} Value ({currentVital.unit}) *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={currentVital.placeholder}
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                    />
                    <span className="absolute right-3.5 top-2.5 text-xs text-slate-400">
                      {currentVital.unit}
                    </span>
                  </div>
                </div>
              )}

              {/* CUSTOM VITAL NAME & UNIT INPUTS */}
              {isCustom && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                      Metric Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Cholesterol, Hemoglobin"
                      value={customMetricName}
                      onChange={(e) => setCustomMetricName(e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                      Measurement Unit
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. mg/dL, g/dL"
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                      Measured Value *
                    </label>
                    <input
                      type="text"
                      placeholder="Enter recorded value"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                    />
                  </div>
                </div>
              )}

              {/* Measurement Date */}
              <div>
                <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                  Date of Measurement
                </label>
                <input
                  type="date"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                />
              </div>

              {/* Clinical Safety Disclaimer Callout */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Clinical Notice:</strong> Never diagnose diabetes, hypertension, or medical conditions from a single reading. If numbers are severely abnormal or accompanied by dizziness, shortness of breath, or headache, seek immediate clinical evaluation.
                </p>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E3EAE5] dark:border-white/10">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 text-xs font-semibold text-[#697873] hover:bg-[#EEF4EF] rounded-full transition-colors active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 text-xs font-bold text-white bg-[#237C70] hover:bg-[#123F3A] disabled:opacity-50 rounded-full shadow-card active:scale-[0.98] flex items-center gap-2 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording...</span>
                    </>
                  ) : (
                    <span>Save to Family Vault</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
