'use client'

import { useState } from 'react'
import { QrCode, ShieldAlert, X, Phone, Droplet, Copy, Check } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { FamilyMember } from '@/lib/mock-data'
import { useTranslation } from '@/lib/i18n'

interface EmergencyQRProps {
  members: FamilyMember[]
}

export function EmergencyQR({ members }: EmergencyQRProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [selectedMemberId, setSelectedMemberId] = useState<string>(members[0]?.id || '')
  const [copied, setCopied] = useState(false)

  const selectedMember = members.find((m) => m.id === selectedMemberId) || members[0]

  const emergencyPayload = selectedMember
    ? JSON.stringify({
        name: selectedMember.name,
        bloodGroup: selectedMember.bloodGroup,
        allergies: selectedMember.allergies,
        conditions: selectedMember.conditions,
        emergencyContact: selectedMember.emergencyContact,
      })
    : ''

  const handleCopy = () => {
    if (selectedMember) {
      const summary = `EMERGENCY MEDICAL PASS\nName: ${selectedMember.name}\nBlood Group: ${selectedMember.bloodGroup}\nContact: ${selectedMember.emergencyContact}\nAllergies: ${selectedMember.allergies || 'None'}`
      navigator.clipboard.writeText(summary)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-5 py-2.5 text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-all active:scale-[0.98] shadow-sm"
      >
        <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
        <span>{t('banner.emergencyPass', 'Emergency QR Pass')}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-sm rounded-2xl border border-[#E3EAE5] dark:border-white/10 bg-white dark:bg-[#122825] p-6 shadow-card-elevated">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600">
                  <QrCode className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-bold text-[#123F3A] dark:text-[#EEF4EF] text-sm">
                    {t('modal.emergencyTitle', 'Emergency Medical Pass')}
                  </h3>
                  <p className="text-[10px] text-[#697873] dark:text-[#8FA69F]">
                    {t('modal.emergencySubtitle', 'Instant access to emergency vitals')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl p-1.5 text-[#697873] hover:bg-[#EEF4EF] dark:hover:bg-[#16332E] hover:text-[#123F3A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Member Selector */}
            <div className="mt-4">
              <label className="block text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] mb-1">
                {t('modal.selectMember', 'Select Family Member')}
              </label>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#FAF9F6] dark:bg-[#0D1C1A] px-3.5 py-2 text-xs text-[#263633] dark:text-[#EEF4EF] focus:border-[#237C70] focus:outline-none font-medium"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relationship})
                  </option>
                ))}
              </select>
            </div>

            {/* Pass Card */}
            {selectedMember && (
              <div className="mt-4 flex flex-col items-center rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-5 text-center">
                {/* QR Code SVG */}
                <div className="rounded-2xl border border-[#E3EAE5] bg-white p-3 shadow-md">
                  <QRCodeSVG
                    value={emergencyPayload || `Family Health App - Emergency Member ID: ${selectedMember.id}`}
                    size={160}
                    level="M"
                    fgColor="#123F3A"
                  />
                </div>

                <h4 className="mt-3 text-base font-extrabold text-[#123F3A] dark:text-[#EEF4EF]">
                  {selectedMember.name}
                </h4>

                <div className="mt-1 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                    <Droplet className="h-3 w-3" /> {selectedMember.bloodGroup}
                  </span>
                  <span className="text-xs text-[#697873] dark:text-[#8FA69F]">
                    {selectedMember.relationship}
                  </span>
                </div>

                {selectedMember.emergencyContact && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-[#697873] dark:text-[#8FA69F] font-medium">
                    <Phone className="h-3 w-3 text-rose-600" />
                    <span>Contact: {selectedMember.emergencyContact}</span>
                  </p>
                )}

                {selectedMember.allergies && (
                  <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                    Allergies: {selectedMember.allergies}
                  </p>
                )}
              </div>
            )}

            {/* Copy Summary Button */}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E3EAE5] dark:border-white/10 bg-[#EEF4EF] dark:bg-[#16332E] py-2 text-xs font-bold text-[#123F3A] dark:text-[#EEF4EF] hover:bg-[#DDF2E8] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Copied Details!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#237C70]" />
                    <span>Copy Emergency Summary</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
