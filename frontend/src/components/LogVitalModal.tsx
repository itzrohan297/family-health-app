'use client'

import React, { useState } from 'react'
import {
  Activity,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  HeartPulse,
  Scale,
  Thermometer,
  Droplet,
  Loader2,
} from 'lucide-react'
import { FamilyMember } from '@/lib/mock-data'
import { recordHealthMetric } from '@/lib/services/metrics'

interface LogVitalModalProps {
  isOpen: boolean
  onClose: () => void
  members: FamilyMember[]
  defaultMemberId?: string
  onVitalLogged?: () => void
}

const COMMON_VITALS = [
  { name: 'Blood Pressure', unit: 'mmHg', placeholder: '120/80', icon: HeartPulse },
  { name: 'Fasting Blood Sugar', unit: 'mg/dL', placeholder: '95', icon: Droplet },
  { name: 'Heart Rate', unit: 'bpm', placeholder: '72', icon: Activity },
  { name: 'Body Weight', unit: 'kg', placeholder: '68.5', icon: Scale },
  { name: 'Oxygen Saturation (SpO2)', unit: '%', placeholder: '98', icon: Activity },
  { name: 'Body Temperature', unit: '°F', placeholder: '98.6', icon: Thermometer },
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
  const [customMetricName, setCustomMetricName] = useState('')
  const [customUnit, setCustomUnit] = useState('')
  const [value, setValue] = useState('')
  const [testDate, setTestDate] = useState(new Date().toISOString().split('T')[0])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  if (!isOpen) return null

  const isCustom = selectedVitalIndex === COMMON_VITALS.length
  const currentVital = !isCustom ? COMMON_VITALS[selectedVitalIndex] : null

  const metricName = isCustom ? customMetricName : currentVital?.name || ''
  const metricUnit = isCustom ? customUnit : currentVital?.unit || ''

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

    if (!value.trim()) {
      setErrorMessage('Please enter the measurement value.')
      return
    }

    setIsSubmitting(true)
    try {
      await recordHealthMetric({
        memberId: selectedMemberId,
        metricName: metricName.trim(),
        metricValue: value.trim(),
        metricUnit: metricUnit.trim(),
        testDate,
      })

      setSuccessMessage('Vital measurement recorded successfully.')
      setValue('')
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#DDF2E8] dark:bg-[#193833] text-[#237C70] dark:text-[#38A394]">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#123F3A] dark:text-[#EEF4EF]">
                Log Vital Measurement
              </h2>
              <p className="text-xs text-[#697873] dark:text-[#8FA69F]">
                Record health metrics and vitals directly into your family vault
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 text-xs bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300 rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Family Member Select */}
          <div>
            <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
              Family Member
            </label>
            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relationship})
                </option>
              ))}
            </select>
          </div>

          {/* Vital Type Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
              Vital Type
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COMMON_VITALS.map((vital, idx) => {
                const Icon = vital.icon
                const isSelected = selectedVitalIndex === idx
                return (
                  <button
                    key={vital.name}
                    type="button"
                    onClick={() => setSelectedVitalIndex(idx)}
                    className={`p-2.5 rounded-xl border text-left text-xs transition-all flex flex-col gap-1 ${
                      isSelected
                        ? 'border-[#237C70] bg-[#DDF2E8]/50 dark:bg-[#193833] text-[#123F3A] dark:text-[#EEF4EF] font-bold shadow-sm'
                        : 'border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#697873] dark:text-[#8FA69F] hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[#237C70]" />
                      <span className="truncate">{vital.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{vital.unit}</span>
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => setSelectedVitalIndex(COMMON_VITALS.length)}
                className={`p-2.5 rounded-xl border text-left text-xs transition-all flex flex-col justify-center ${
                  isCustom
                    ? 'border-[#237C70] bg-[#DDF2E8]/50 dark:bg-[#193833] text-[#123F3A] dark:text-[#EEF4EF] font-bold shadow-sm'
                    : 'border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] text-[#697873] dark:text-[#8FA69F] hover:bg-slate-50'
                }`}
              >
                <span>+ Custom Metric</span>
                <span className="text-[10px] text-slate-400">Other lab test</span>
              </button>
            </div>
          </div>

          {/* Custom Metric Fields */}
          {isCustom && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                  Metric Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cholesterol, Hemoglobin"
                  value={customMetricName}
                  onChange={(e) => setCustomMetricName(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3 py-2 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                  Unit
                </label>
                <input
                  type="text"
                  placeholder="e.g. mg/dL, g/dL"
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3 py-2 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                />
              </div>
            </div>
          )}

          {/* Measurement Value & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                Value {metricUnit ? `(${metricUnit})` : ''}
              </label>
              <input
                type="text"
                placeholder={currentVital?.placeholder || 'e.g. 120 or 120/80'}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
                className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#123F3A] dark:text-[#EEF4EF] mb-1.5">
                Recorded Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  className="w-full text-xs rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2.5 text-[#123F3A] dark:text-[#EEF4EF] focus:outline-none focus:ring-2 focus:ring-[#237C70]"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#E3EAE5] dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-[#697873] hover:text-[#123F3A] dark:hover:text-[#EEF4EF] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !value.trim()}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold rounded-xl bg-[#237C70] hover:bg-[#1b6258] text-white shadow-sm disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Measurement</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
